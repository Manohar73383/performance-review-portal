sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
  "use strict";

  const STAGES = {
    GOAL_SETTING: ["Setting goals", "None"],
    GOAL_APPROVAL: ["Waiting for goal approval", "Warning"],
    IN_PROGRESS: ["In progress", "Information"],
    MANAGER_REVIEW: ["Waiting for manager review", "Warning"],
    HR_PUBLISH: ["Waiting for HR", "Warning"],
    PUBLISHED: ["Published", "Success"]
  };

  return Controller.extend("perf.review.controller.BaseController", {
    session: function () {
      return this.getOwnerComponent().session;
    },

    navTo: function (route, args) {
      this.getOwnerComponent().getRouter().navTo(route, args);
    },

    stageText: function (stage) {
      return stage ? STAGES[stage][0] : "";
    },

    stageState: function (stage) {
      return stage ? STAGES[stage][1] : "None";
    },

    onCycleChange: function () {
      this.session().loadAll();
    }
  });
});
