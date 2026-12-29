sap.ui.define(["perf/review/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("perf.review.controller.Login", {
    onLogin: async function () {
      if (await this.session().login()) {
        this.navTo("reviews");
      }
    }
  });
});
