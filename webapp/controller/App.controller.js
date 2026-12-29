sap.ui.define(["perf/review/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("perf.review.controller.App", {
    onMenuSelect: function (event) {
      this.navTo(event.getParameter("item").getKey());
    },

    onToggleMenu: function () {
      const page = this.byId("toolPage");
      page.setSideExpanded(!page.getSideExpanded());
    },

    onLogout: function () {
      this.session().logout();
    }
  });
});
