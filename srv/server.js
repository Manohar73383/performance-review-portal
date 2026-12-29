const path = require("node:path");
const express = require("express");
const { createRouter } = require("./app");
const { createDb } = require("./db");
const { seedDemoData } = require("./seed");

const db = createDb(process.env.DB_FILE || "portal.db");
if (process.env.DEMO_DATA) {
  seedDemoData(db);
}
const app = express();
app.use("/api", createRouter(db));
// The built UI (npm run build). During development "npm start" serves it instead.
app.use(express.static(path.join(__dirname, "..", "dist")));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Portal on http://localhost:${port}`));
