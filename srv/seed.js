const { createReviewService } = require("./reviews");
const { createGoalService } = require("./goals");
const { createCycleService } = require("./cycles");

// Sample reviews at different stages, created through the same rules the API uses.
function seedDemoData(db) {
  if (db.prepare("SELECT COUNT(*) AS n FROM cycle").get().n) {
    return;
  }
  const reviews = createReviewService(db);
  const goals = createGoalService(db, reviews);
  const user = (username) => db.prepare("SELECT id, name, role FROM user WHERE username = ?").get(username);
  const [hari, meera, asha, ravi] = ["hari", "meera", "asha", "ravi"].map(user);
  createCycleService(db, reviews).open(hari, `Annual review ${new Date().getFullYear()}`);
  const reviewOf = (employee) => db.prepare("SELECT id FROM review WHERE employee_id = ?").get(employee.id).id;

  for (const employee of [asha, ravi]) {
    const id = reviewOf(employee);
    goals.add(employee, id, { title: "Deliver the new reporting module", weight: 60 });
    goals.add(employee, id, { title: "Reduce open defects by half", weight: 40 });
    reviews.perform(employee, id, "SUBMIT_GOALS");
  }
  const id = reviewOf(asha);
  reviews.perform(meera, id, "APPROVE_GOALS");
  for (const goal of reviews.details(asha, id).goals) {
    goals.update(asha, goal.id, { progress: 100, self_rating: 4, self_comment: "Completed on time" });
  }
  reviews.perform(asha, id, "SUBMIT_SELF");
}

module.exports = { seedDemoData };
