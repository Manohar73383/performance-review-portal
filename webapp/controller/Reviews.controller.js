sap.ui.define(["perf/review/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("perf.review.controller.Reviews", {
    onOpen: function (event) {
      this.navTo("review", { id: event.getSource().getBindingContext().getProperty("id") });
    }
  });
});
