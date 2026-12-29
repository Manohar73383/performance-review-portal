const { HttpError } = require("./errors");
const { permissions } = require("./workflow");

const wholeNumber = (value, min, max, name) => {
  const number = Number(value);
  if (value === "" || value === null || !Number.isInteger(number) || number < min || number > max) {
    throw new HttpError(400, `${name} must be a whole number from ${min} to ${max}`);
  }
  return number;
};
const text = (value, name, required) => {
  const result = typeof value === "string" ? value.trim() : "";
  if ((required && !result) || result.length > 300) {
    throw new HttpError(400, `${name} must be ${required ? "1" : "0"} to 300 characters`);
  }
  return result;
};

function createGoalService(db, reviews) {
  // Loads a goal only if the user may see its review.
  function findGoal(user, goalId) {
    const goal = db.prepare("SELECT * FROM goal WHERE id = ?").get(goalId);
    if (!goal) {
      throw new HttpError(404, "Goal not found");
    }
    return { goal, review: reviews.find(user, goal.review_id) };
  }

  function requireEdit(user, review) {
    if (!permissions(user, review).editGoals) {
      throw new HttpError(403, "Goals cannot be changed now");
    }
  }

  function add(user, reviewId, body) {
    const review = reviews.find(user, reviewId);
    requireEdit(user, review);
    const title = text(body.title, "Goal", true);
    const weight = wholeNumber(body.weight, 1, 100, "Weight");
    db.prepare("INSERT INTO goal (review_id, title, weight) VALUES (?, ?, ?)").run(review.id, title, weight);
    reviews.log(review.id, user.id, "Added goal", title);
    return reviews.details(user, review.id);
  }

  function remove(user, goalId) {
    const { goal, review } = findGoal(user, goalId);
    requireEdit(user, review);
    db.prepare("DELETE FROM goal WHERE id = ?").run(goal.id);
    reviews.log(review.id, user.id, "Removed goal", goal.title);
    return reviews.details(user, review.id);
  }

  // Which fields can change depends on who is asking and on the stage.
  function update(user, goalId, body) {
    const { goal, review } = findGoal(user, goalId);
    const can = permissions(user, review);
    if (can.selfReview) {
      db.prepare("UPDATE goal SET progress = ?, self_rating = ?, self_comment = ? WHERE id = ?").run(
        wholeNumber(body.progress, 0, 100, "Progress"),
        body.self_rating ? wholeNumber(body.self_rating, 1, 5, "Rating") : null,
        text(body.self_comment, "Comment"),
        goal.id
      );
      reviews.log(review.id, user.id, "Updated progress", goal.title);
    } else if (can.managerReview) {
      db.prepare("UPDATE goal SET manager_rating = ?, manager_comment = ? WHERE id = ?").run(
        wholeNumber(body.manager_rating, 1, 5, "Rating"),
        text(body.manager_comment, "Comment"),
        goal.id
      );
      // No history entry: it would tell the employee about a rating that is still private.
    } else {
      throw new HttpError(403, "This goal cannot be changed now");
    }
    return reviews.details(user, review.id);
  }

  return { add, remove, update };
}

module.exports = { createGoalService };
