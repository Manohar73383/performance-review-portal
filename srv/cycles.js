const { HttpError } = require("./errors");

// Stages grouped for the pie chart, in the order a review goes through them.
const GROUPS = [
  { label: "Goal setting", stages: ["GOAL_SETTING", "GOAL_APPROVAL"] },
  { label: "In progress", stages: ["IN_PROGRESS"] },
  { label: "Under review", stages: ["MANAGER_REVIEW", "HR_PUBLISH"] },
  { label: "Published", stages: ["PUBLISHED"] }
];
const average = (values) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null);

const STAGES = ["GOAL_SETTING", "GOAL_APPROVAL", "IN_PROGRESS", "MANAGER_REVIEW", "HR_PUBLISH", "PUBLISHED"];

function createCycleService(db, reviews) {
  const list = () => db.prepare("SELECT * FROM cycle ORDER BY id DESC").all();

  function requireHr(user) {
    if (user.role !== "HR") {
      throw new HttpError(403, "Only HR can manage review cycles");
    }
  }

  // Opening a cycle creates one review for every employee who has a manager.
  function open(user, name) {
    requireHr(user);
    const title = typeof name === "string" ? name.trim() : "";
    if (!title || title.length > 60) {
      throw new HttpError(400, "Cycle name must be 1 to 60 characters");
    }
    if (list().some((cycle) => cycle.status === "OPEN" || cycle.name === title)) {
      throw new HttpError(409, "Close the open cycle first, and use a new name");
    }
    const { lastInsertRowid } = db.prepare("INSERT INTO cycle (name) VALUES (?)").run(title);
    db.prepare(
      "INSERT INTO review (cycle_id, employee_id) SELECT ?, id FROM user WHERE manager_id IS NOT NULL"
    ).run(lastInsertRowid);
    return list();
  }

  function close(user, id) {
    requireHr(user);
    if (!db.prepare("UPDATE cycle SET status = 'CLOSED' WHERE id = ? AND status = 'OPEN'").run(id).changes) {
      throw new HttpError(404, "No open cycle with this id");
    }
    return list();
  }

  function dashboard(user, cycleId) {
    if (user.role === "EMPLOYEE") {
      throw new HttpError(403, "Only managers and HR can open the dashboard");
    }
    const rows = reviews.list(user, cycleId);
    // A rating counts only after the manager has submitted it.
    const rated = rows.filter((r) => ["HR_PUBLISH", "PUBLISHED"].includes(r.stage));
    const progressOf = db.prepare(
      "SELECT SUM(progress * weight) * 1.0 / SUM(weight) AS value FROM goal WHERE review_id = ?"
    );
    const progress = rows
      .map((r) => ({ label: r.employee, value: progressOf.get(r.id).value }))
      .filter((item) => item.value !== null)
      .map((item) => ({ ...item, value: Math.round(item.value) }));
    const published = rows.filter((r) => r.stage === "PUBLISHED").length;
    const rating = average(rated.map((r) => r.rating));
    const withPercent = (items) => {
      const max = Math.max(1, ...items.map((item) => item.value));
      return items.map((item) => ({ ...item, percent: (item.value / max) * 100 }));
    };
    return {
      kpis: {
        total: rows.length,
        completion: rows.length ? Math.round((100 * published) / rows.length) : 0,
        rating: rating === null ? "-" : rating.toFixed(1),
        progress: Math.round(average(progress.map((item) => item.value)) || 0)
      },
      groups: GROUPS.map((group) => ({
        label: group.label, value: rows.filter((r) => group.stages.includes(r.stage)).length
      })),
      progress,
      stages: withPercent(STAGES.map((stage) => ({ stage, value: rows.filter((r) => r.stage === stage).length }))),
      ratings: withPercent([1, 2, 3, 4, 5].map((score) => ({
        label: `Rating ${score}`,
        value: rated.filter((r) => r.rating !== null && Math.round(r.rating) === score).length
      })))
    };
  }

  return { list, open, close, dashboard };
}

module.exports = { createCycleService };
