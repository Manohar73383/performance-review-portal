// The review moves through these stages:
// GOAL_SETTING -> GOAL_APPROVAL -> IN_PROGRESS -> MANAGER_REVIEW -> HR_PUBLISH -> PUBLISHED
const ACTIONS = {
  SUBMIT_GOALS: { from: "GOAL_SETTING", to: "GOAL_APPROVAL", by: "owner", label: "Submit goals" },
  APPROVE_GOALS: { from: "GOAL_APPROVAL", to: "IN_PROGRESS", by: "manager", label: "Approve goals" },
  RETURN_GOALS: { from: "GOAL_APPROVAL", to: "GOAL_SETTING", by: "manager", label: "Send back", needsNote: true },
  SUBMIT_SELF: { from: "IN_PROGRESS", to: "MANAGER_REVIEW", by: "owner", label: "Submit self review" },
  SUBMIT_REVIEW: { from: "MANAGER_REVIEW", to: "HR_PUBLISH", by: "manager", label: "Submit rating" },
  RETURN_SELF: { from: "MANAGER_REVIEW", to: "IN_PROGRESS", by: "manager", label: "Send back", needsNote: true },
  PUBLISH: { from: "HR_PUBLISH", to: "PUBLISHED", by: "hr", label: "Publish" }
};

// What this user is to this review.
function relations(user, review) {
  return {
    owner: review.employee_id === user.id,
    manager: review.manager_id === user.id,
    hr: user.role === "HR"
  };
}

function permissions(user, review) {
  const is = relations(user, review);
  const open = review.cycle_status === "OPEN";
  return {
    editGoals: open && is.owner && review.stage === "GOAL_SETTING",
    selfReview: open && is.owner && review.stage === "IN_PROGRESS",
    managerReview: open && is.manager && review.stage === "MANAGER_REVIEW",
    actions: Object.entries(ACTIONS)
      .filter(([, action]) => open && action.from === review.stage && is[action.by])
      .map(([key, action]) => ({ key, label: action.label, needsNote: !!action.needsNote }))
  };
}

// Returns why the goals are not ready for this action, or null.
function blocker(action, goals) {
  const total = goals.reduce((sum, goal) => sum + goal.weight, 0);
  if (action === "SUBMIT_GOALS" && total !== 100) {
    return `Goal weights must add up to 100 (now ${total})`;
  }
  if (action === "SUBMIT_SELF" && goals.some((goal) => !goal.self_rating)) {
    return "Rate every goal before submitting";
  }
  if (action === "SUBMIT_REVIEW" && goals.some((goal) => !goal.manager_rating)) {
    return "Rate every goal before submitting";
  }
  return null;
}

// Weighted average of the manager ratings, on the 1 to 5 scale.
function overallRating(goals) {
  if (!goals.length || goals.some((goal) => !goal.manager_rating)) {
    return null;
  }
  const sum = goals.reduce((total, goal) => total + goal.manager_rating * goal.weight, 0);
  return Math.round(sum) / 100;
}

module.exports = { ACTIONS, relations, permissions, blocker, overallRating };
