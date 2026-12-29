const express = require("express");
const { createAuth } = require("./auth");
const { createReviewService } = require("./reviews");
const { createGoalService } = require("./goals");
const { createCycleService } = require("./cycles");

function createRouter(db) {
  const router = express.Router();
  const auth = createAuth(db);
  const reviews = createReviewService(db);
  const goals = createGoalService(db, reviews);
  const cycles = createCycleService(db, reviews);

  router.use(express.json());
  router.use(auth.router);
  router.use(auth.requireUser);

  router.get("/cycles", (req, res) => res.json(cycles.list()));
  router.post("/cycles", (req, res) => res.status(201).json(cycles.open(req.user, (req.body || {}).name)));
  router.post("/cycles/:id/close", (req, res) => res.json(cycles.close(req.user, req.params.id)));
  router.get("/dashboard", (req, res) => res.json(cycles.dashboard(req.user, Number(req.query.cycle) || 0)));
  router.get("/reviews", (req, res) => res.json(reviews.list(req.user, Number(req.query.cycle) || 0)));
  router.get("/reviews/:id", (req, res) => res.json(reviews.details(req.user, req.params.id)));
  router.post("/reviews/:id/goals", (req, res) =>
    res.status(201).json(goals.add(req.user, req.params.id, req.body || {})));
  router.post("/reviews/:id/actions", (req, res) =>
    res.json(reviews.perform(req.user, req.params.id, (req.body || {}).action, (req.body || {}).note)));
  router.put("/goals/:id", (req, res) => res.json(goals.update(req.user, req.params.id, req.body || {})));
  router.delete("/goals/:id", (req, res) => res.json(goals.remove(req.user, req.params.id)));

  router.use((error, req, res, next) => {
    if (!error.status) {
      console.error(error);
    }
    res.status(error.status || 500).json({ error: error.status ? error.message : "Something went wrong" });
  });

  return router;
}

module.exports = { createRouter };
