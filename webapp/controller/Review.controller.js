sap.ui.define(["perf/review/controller/BaseController", "sap/m/MessageToast"], function (BaseController, MessageToast) {
  "use strict";

  return BaseController.extend("perf.review.controller.Review", {
    onBack: function () {
      this.navTo("reviews");
    },

    onAddGoal: async function () {
      const model = this.session().model();
      const url = "api/reviews/" + model.getProperty("/review/id") + "/goals";
      if (this.session().showReview(await this.session().send(url, "POST", model.getProperty("/newGoal")))) {
        model.setProperty("/newGoal", {});
      }
    },

    onSaveGoal: async function (event) {
      const goal = event.getSource().getBindingContext().getObject();
      // Copy the goals first, so that unsaved edits on the other goals are not lost.
      const edited = this.session().model().getProperty("/review/goals").map((item) => ({ ...item }));
      if (this.session().showReview(await this.session().send("api/goals/" + goal.id, "PUT", goal))) {
        const goals = this.session().model().getProperty("/review/goals");
        this.session().model().setProperty("/review/goals",
          goals.map((item) => (item.id === goal.id ? item : edited.find((e) => e.id === item.id) || item)));
        MessageToast.show("Saved");
      }
    },

    onRemoveGoal: async function (event) {
      const goal = event.getSource().getBindingContext().getObject();
      this.session().showReview(await this.session().send("api/goals/" + goal.id, "DELETE"));
    },

    onAction: async function (event) {
      const action = event.getSource().getBindingContext().getProperty("key");
      const model = this.session().model();
      const url = "api/reviews/" + model.getProperty("/review/id") + "/actions";
      const body = { action: action, note: model.getProperty("/note") };
      if (this.session().showReview(await this.session().send(url, "POST", body))) {
        model.setProperty("/note", "");
        MessageToast.show("Done");
      }
    }
  });
});
