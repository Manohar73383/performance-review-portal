const { HttpError } = require("./errors");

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
    const withPercent = (items) => {
      const max = Math.max(1, ...items.map((item) => item.value));
      return items.map((item) => ({ ...item, percent: (item.value / max) * 100 }));
    };
    return {
      stages: withPercent(STAGES.map((stage) => ({ stage, value: rows.filter((r) => r.stage === stage).length }))),
      ratings: withPercent([5, 4, 3, 2, 1].map((score) => ({
        label: `Rating ${score}`,
        value: rows.filter((r) => r.rating !== null && Math.round(r.rating) === score).length
      })))
    };
  }

  return { list, open, close, dashboard };
}

module.exports = { createCycleService };
