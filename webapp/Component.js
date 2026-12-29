sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/json/JSONModel",
  "perf/review/service/Session"
], function (UIComponent, JSONModel, Session) {
  "use strict";

  return UIComponent.extend("perf.review.Component", {
    metadata: { manifest: "json", interfaces: ["sap.ui.core.IAsyncContentCreation"] },

    init: function () {
      UIComponent.prototype.init.apply(this, arguments);
      this.setModel(new JSONModel());
      this.session = new Session(this);
      this.session.reset();

      const router = this.getRouter();
      router.attachBeforeRouteMatched(function (event) {
        const route = event.getParameter("name");
        if (route !== "login" && !this.session.isLoggedIn()) {
          // Redirect after this navigation finishes, or its page would cover the login page.
          setTimeout(function () { router.navTo("login", {}, true); });
          return;
        }
        this.getModel().setProperty("/route", route);
        if (route === "review") {
          this.session.loadReview(event.getParameter("arguments").id);
        } else if (route !== "login") {
          this.session.loadAll();
        }
      }, this);
      router.initialize();
    }
  });
});
