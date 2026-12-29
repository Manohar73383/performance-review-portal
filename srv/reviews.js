const { HttpError } = require("./errors");
const { ACTIONS, relations, permissions, blocker, overallRating } = require("./workflow");

const SELECT_REVIEWS = `SELECT review.id, review.stage, review.employee_id, user.name AS employee,
  user.manager_id, manager.name AS manager, cycle.id AS cycle_id, cycle.name AS cycle,
  cycle.status AS cycle_status
  FROM review
  JOIN user ON user.id = review.employee_id
  JOIN user AS manager ON manager.id = user.manager_id
  JOIN cycle ON cycle.id = review.cycle_id`;

// Manager ratings stay private until HR publishes them.
function canSeeRating(user, review) {
  const is = relations(user, review);
  return is.manager || is.hr || review.stage === "PUBLISHED";
}

function createReviewService(db) {
  const goalsOf = (reviewId) => db.prepare("SELECT * FROM goal WHERE review_id = ? ORDER BY id").all(reviewId);
  const log = (reviewId, userId, action, note = "") =>
    db.prepare("INSERT INTO history (review_id, user_id, action, note) VALUES (?, ?, ?, ?)")
      .run(reviewId, userId, action, note);

  // Employees see their own review, managers their team, HR everyone.
  function list(user, cycleId) {
    return db.prepare(
      `${SELECT_REVIEWS}
       WHERE cycle.id = ? AND (? = 'HR' OR review.employee_id = ? OR user.manager_id = ?)
       ORDER BY user.name`
    ).all(cycleId, user.role, user.id, user.id).map((review) => ({
      ...review,
      rating: canSeeRating(user, review) ? overallRating(goalsOf(review.id)) : null
    }));
  }

  function find(user, id) {
    const review = db.prepare(`${SELECT_REVIEWS} WHERE review.id = ?`).get(id);
    const is = review && relations(user, review);
    if (!review || !(is.owner || is.manager || is.hr)) {
      throw new HttpError(404, "Review not found");
    }
    return review;
  }

  function details(user, id) {
    const review = find(user, id);
    const visible = canSeeRating(user, review);
    const goals = goalsOf(review.id);
    return {
      ...review,
      rating: visible ? overallRating(goals) : null,
      goals: goals.map((goal) => (visible ? goal : { ...goal, manager_rating: null, manager_comment: "" })),
      history: db.prepare(
        `SELECT user.name, action, note, created_at FROM history
         JOIN user ON user.id = history.user_id WHERE review_id = ? ORDER BY history.id DESC`
      ).all(review.id),
      permissions: permissions(user, review)
    };
  }

  function perform(user, id, key, note) {
    const review = find(user, id);
    const allowed = permissions(user, review).actions.find((action) => action.key === key);
    if (!allowed) {
      throw new HttpError(403, "You cannot do this now");
    }
    const text = typeof note === "string" ? note.trim().slice(0, 300) : "";
    if (allowed.needsNote && !text) {
      throw new HttpError(400, "Write a note to explain what to change");
    }
    const problem = blocker(key, goalsOf(review.id));
    if (problem) {
      throw new HttpError(409, problem);
    }
    db.prepare("UPDATE review SET stage = ? WHERE id = ?").run(ACTIONS[key].to, review.id);
    log(review.id, user.id, ACTIONS[key].label, text);
    return details(user, id);
  }

  return { list, find, details, perform, log };
}

module.exports = { createReviewService };
