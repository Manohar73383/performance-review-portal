const { test, before, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const { createRouter } = require("../srv/app");
const { createDb } = require("../srv/db");
const { seedDemoData } = require("../srv/seed");

let server, base;
const token = {};

async function call(user, path, method = "GET", body) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(user && { Authorization: `Bearer ${token[user]}` }) },
    body: body && JSON.stringify(body)
  });
  return { status: res.status, data: await res.json() };
}
const act = (user, id, action, note) => call(user, `/reviews/${id}/actions`, "POST", { action, note });
const idOf = async (name) => (await call("hari", "/reviews?cycle=1")).data.find((r) => r.employee === name).id;

before(async () => {
  const app = express();
  app.use("/api", createRouter(createDb()));
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
  for (const username of ["hari", "meera", "asha", "ravi"]) {
    token[username] = (await call(null, "/login", "POST", { username, password: "demo123" })).data.token;
  }
});
after(() => server.close());

test("only HR opens a cycle, and only one at a time", async () => {
  assert.strictEqual((await call("meera", "/cycles", "POST", { name: "2027" })).status, 403);
  assert.strictEqual((await call("hari", "/cycles", "POST", { name: "2027" })).status, 201);
  assert.strictEqual((await call("hari", "/cycles", "POST", { name: "2028" })).status, 409);
});

test("each role sees the right reviews", async () => {
  assert.strictEqual((await call("asha", "/reviews?cycle=1")).data.length, 1);
  assert.strictEqual((await call("meera", "/reviews?cycle=1")).data.length, 3);
  assert.strictEqual((await call("ravi", `/reviews/${await idOf("Asha")}`)).status, 404);
});

test("goal weights must total 100", async () => {
  const id = await idOf("Asha");
  await call("asha", `/reviews/${id}/goals`, "POST", { title: "Goal A", weight: 60 });
  assert.strictEqual((await act("asha", id, "SUBMIT_GOALS")).status, 409);
  await call("asha", `/reviews/${id}/goals`, "POST", { title: "Goal B", weight: 40 });
  assert.strictEqual((await act("asha", id, "SUBMIT_GOALS")).data.stage, "GOAL_APPROVAL");
});

test("sending back needs a note, and only the manager approves", async () => {
  const id = await idOf("Asha");
  assert.strictEqual((await act("asha", id, "APPROVE_GOALS")).status, 403);
  assert.strictEqual((await act("meera", id, "RETURN_GOALS")).status, 400);
  assert.strictEqual((await act("meera", id, "RETURN_GOALS", "Be specific")).data.stage, "GOAL_SETTING");
  await act("asha", id, "SUBMIT_GOALS");
  assert.strictEqual((await act("meera", id, "APPROVE_GOALS")).data.stage, "IN_PROGRESS");
});

test("ratings stay private until HR publishes", async () => {
  const id = await idOf("Asha");
  const goals = (await call("asha", `/reviews/${id}`)).data.goals;
  assert.strictEqual((await act("asha", id, "SUBMIT_SELF")).status, 409);
  for (const goal of goals) {
    await call("asha", `/goals/${goal.id}`, "PUT", { progress: 90, self_rating: 4, self_comment: "Done" });
  }
  await act("asha", id, "SUBMIT_SELF");
  await call("meera", `/goals/${goals[0].id}`, "PUT", { manager_rating: 5, manager_comment: "Great" });
  await call("meera", `/goals/${goals[1].id}`, "PUT", { manager_rating: 3 });
  assert.strictEqual((await act("meera", id, "SUBMIT_REVIEW")).data.rating, 4.2);

  const hidden = (await call("asha", `/reviews/${id}`)).data;
  assert.deepStrictEqual([hidden.rating, hidden.goals[0].manager_rating, hidden.goals[0].manager_comment], [null, null, ""]);

  assert.strictEqual((await act("meera", id, "PUBLISH")).status, 403);
  await act("hari", id, "PUBLISH");
  assert.strictEqual((await call("asha", `/reviews/${id}`)).data.rating, 4.2);
});

test("a closed cycle cannot be changed", async () => {
  await call("hari", "/cycles/1/close", "POST");
  const id = await idOf("Ravi");
  const res = await call("ravi", `/reviews/${id}/goals`, "POST", { title: "Late goal", weight: 100 });
  assert.strictEqual(res.status, 403);
});

test("the dashboard is for managers and HR", async () => {
  assert.strictEqual((await call("asha", "/dashboard?cycle=1")).status, 403);
  const { data } = await call("meera", "/dashboard?cycle=1");
  assert.strictEqual(data.stages.find((s) => s.stage === "PUBLISHED").value, 1);
});

test("demo data loads once", () => {
  const db = createDb();
  seedDemoData(db);
  seedDemoData(db);
  assert.strictEqual(db.prepare("SELECT COUNT(*) AS n FROM review").get().n, 3);
});

test("dashboard gives KPI and chart data", () => {
  const db = createDb();
  seedDemoData(db);
  const reviews = require("../srv/reviews").createReviewService(db);
  const cycles = require("../srv/cycles").createCycleService(db, reviews);
  const meera = db.prepare("SELECT id, role FROM user WHERE username = 'meera'").get();
  const data = cycles.dashboard(meera, 1);
  assert.deepStrictEqual(data.kpis, { total: 3, completion: 33, rating: "4.0", progress: 60 });
  assert.deepStrictEqual(data.groups.map((g) => g.value), [1, 0, 1, 1]);
  assert.deepStrictEqual(data.progress.map((p) => p.value), [100, 0, 81]);
  assert.deepStrictEqual(data.ratings.map((r) => r.value), [0, 0, 0, 1, 0]);
});
