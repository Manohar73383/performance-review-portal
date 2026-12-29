const crypto = require("node:crypto");
const express = require("express");
const { verifyPassword } = require("./password");

const SESSION_MS = 8 * 60 * 60 * 1000;
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

function createAuth(db) {
  const router = express.Router();

  // Every route mounted after this middleware needs a valid token.
  function requireUser(req, res, next) {
    const token = (req.get("Authorization") || "").replace(/^Bearer /, "");
    const user = db.prepare(
      `SELECT user.id, user.name, user.role FROM session
       JOIN user ON user.id = session.user_id
       WHERE session.token_hash = ? AND session.expires_at > ?`
    ).get(sha256(token), Date.now());
    if (!user) {
      return res.status(401).json({ error: "Please log in" });
    }
    req.user = user;
    req.token = token;
    next();
  }

  router.post("/login", (req, res) => {
    const { username, password } = req.body || {};
    const user = typeof username === "string" &&
      db.prepare("SELECT * FROM user WHERE username = ?").get(username.trim().toLowerCase());
    if (!user || typeof password !== "string" || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "Wrong username or password" });
    }
    const token = crypto.randomBytes(32).toString("hex");
    db.prepare("INSERT INTO session (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .run(sha256(token), user.id, Date.now() + SESSION_MS);
    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  });

  router.post("/logout", requireUser, (req, res) => {
    db.prepare("DELETE FROM session WHERE token_hash = ?").run(sha256(req.token));
    res.json({});
  });

  return { router, requireUser };
}

module.exports = { createAuth };
