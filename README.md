# Performance Review Portal

Yearly goal setting and performance reviews for employees, managers and HR.

**[Live demo](https://performance-review-portal-257j.onrender.com)**: log in as `meera` (manager) or `hari` (HR), password `demo123`. The first load can be slow.

**Stack:** SAPUI5 (OpenUI5) · Node.js · Express · SQL (SQLite)

## Review flow

```
Set goals → Manager approves → Track progress → Self review → Manager rating → HR publishes
```

Managers can send goals or a self review back with a note.

## Features

- Three roles: employee, manager and HR
- Weighted goals that must add up to 100%
- Manager ratings stay hidden from the employee until HR publishes them
- History of who did what on each review
- Dashboard with KPI cards, a donut chart and column charts (custom SAPUI5 controls drawing SVG)
- HR opens and closes review cycles

![Reviews](reviews.png)

![Review](review.png)

![Dashboard](dashboard.png)

## Run

Needs Node.js 22.13 or later (below 23).

```bash
npm install
npm start
```

Open `http://localhost:8080/index.html` on the computer running the app.

Demo accounts (password `demo123`):

| Username | Role |
|---|---|
| `asha`, `ravi`, `sana` | Employee |
| `meera` | Manager |
| `hari` | HR |

```bash
npm test
```

## Code layout

| Path | Contents |
|---|---|
| `srv/workflow.js` | Stages, allowed actions and permissions |
| `srv/reviews.js`, `goals.js`, `cycles.js` | Business logic |
| `srv/app.js` | REST routes |
| `webapp/` | SAPUI5 views, controllers and routing |
| `test/` | API tests |

## Notes

- All permissions are checked on the server. Passwords and session tokens are stored hashed.
- This is a demo: the accounts are public and there is no login rate limit. SQLite stands in for SAP HANA.
- `render.yaml` describes a free web service on Render. Its database is temporary.
