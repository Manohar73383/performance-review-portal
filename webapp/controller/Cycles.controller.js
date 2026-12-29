sap.ui.define(["perf/review/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("perf.review.controller.Cycles", {
    onOpenCycle: async function () {
      const session = this.session();
      const model = session.model();
      if (await session.send("api/cycles", "POST", { name: model.getProperty("/newCycle") })) {
        model.setProperty("/newCycle", "");
        model.setProperty("/cycleId", "");
        session.loadAll();
      }
    },

    onCloseCycle: async function (event) {
      const id = event.getSource().getBindingContext().getProperty("id");
      if (await this.session().send("api/cycles/" + id + "/close", "POST")) {
        this.session().loadAll();
      }
    }
  });
});
