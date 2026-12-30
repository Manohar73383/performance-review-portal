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
  const [hari, meera, asha, ravi, sana] = ["hari", "meera", "asha", "ravi", "sana"].map(user);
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

  const done = reviewOf(sana);
  goals.add(sana, done, { title: "Automate release testing", weight: 70 });
  goals.add(sana, done, { title: "Mentor a new joiner", weight: 30 });
  reviews.perform(sana, done, "SUBMIT_GOALS");
  reviews.perform(meera, done, "APPROVE_GOALS");
  const sanaGoals = reviews.details(sana, done).goals;
  sanaGoals.forEach((goal, index) => {
    goals.update(sana, goal.id, { progress: index ? 60 : 90, self_rating: 4, self_comment: "" });
  });
  reviews.perform(sana, done, "SUBMIT_SELF");
  sanaGoals.forEach((goal) => goals.update(meera, goal.id, { manager_rating: 4 }));
  reviews.perform(meera, done, "SUBMIT_REVIEW");
  reviews.perform(hari, done, "PUBLISH");
}

module.exports = { seedDemoData };
