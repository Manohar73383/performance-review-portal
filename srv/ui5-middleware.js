// Mounts the API inside the UI5 dev server so UI and API share one port.
const express = require("express");
const { createRouter } = require("./app");
const { createDb } = require("./db");
const { seedDemoData } = require("./seed");

module.exports = function () {
  const db = createDb(process.env.DB_FILE || "portal.db");
  seedDemoData(db);
  const app = express();
  app.use("/api", createRouter(db));
  return app;
};
