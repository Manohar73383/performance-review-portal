const { DatabaseSync } = require("node:sqlite");
const { hashPassword } = require("./password");

// Demo accounts. Everyone with a manager gets a review in each cycle.
const DEMO_USERS = [
  { username: "hari", name: "Hari", role: "HR", manager: null },
  { username: "meera", name: "Meera", role: "MANAGER", manager: null },
  { username: "asha", name: "Asha", role: "EMPLOYEE", manager: "meera" },
  { username: "ravi", name: "Ravi", role: "EMPLOYEE", manager: "meera" },
  { username: "sana", name: "Sana", role: "EMPLOYEE", manager: "meera" }
];
const DEMO_PASSWORD = "demo123";

function createDb(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS user (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('EMPLOYEE', 'MANAGER', 'HR')),
      manager_id INTEGER REFERENCES user(id),
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS session (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES user(id),
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cycle (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED'))
    );
    CREATE TABLE IF NOT EXISTS review (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id INTEGER NOT NULL REFERENCES cycle(id),
      employee_id INTEGER NOT NULL REFERENCES user(id),
      stage TEXT NOT NULL DEFAULT 'GOAL_SETTING',
      UNIQUE (cycle_id, employee_id)
    );
    CREATE TABLE IF NOT EXISTS goal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      review_id INTEGER NOT NULL REFERENCES review(id),
      title TEXT NOT NULL,
      weight INTEGER NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      self_rating INTEGER,
      self_comment TEXT NOT NULL DEFAULT '',
      manager_rating INTEGER,
      manager_comment TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      review_id INTEGER NOT NULL REFERENCES review(id),
      user_id INTEGER NOT NULL REFERENCES user(id),
      action TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const insert = db.prepare(
    `INSERT OR IGNORE INTO user (username, name, role, manager_id, password_hash)
     VALUES (?, ?, ?, (SELECT id FROM user WHERE username = ?), ?)`
  );
  for (const user of DEMO_USERS) {
    insert.run(user.username, user.name, user.role, user.manager, hashPassword(DEMO_PASSWORD));
  }
  return db;
}

module.exports = { createDb };
