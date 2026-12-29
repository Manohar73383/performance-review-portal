sap.ui.define(["sap/ui/base/Object", "sap/m/MessageToast"], function (BaseObject, MessageToast) {
  "use strict";

  const emptyState = () => ({
    route: "login", login: {}, user: {}, cycles: [], cycleId: "", reviews: [],
    review: {}, newGoal: {}, note: "", newCycle: "", dashboard: {}
  });

  return BaseObject.extend("perf.review.service.Session", {
    constructor: function (component) {
      this._component = component;
      this._token = null;
    },

    isLoggedIn: function () {
      return !!this._token;
    },

    model: function () {
      return this._component.getModel();
    },

    reset: function () {
      this._token = null;
      this.model().setData(emptyState());
    },

    login: async function () {
      const result = await this.send("api/login", "POST", this.model().getProperty("/login"));
      if (result) {
        this._token = result.token;
        this.model().setData({ ...emptyState(), user: result.user });
      }
      return !!result;
    },

    logout: async function () {
      await this.send("api/logout", "POST");
      this.reset();
      this._component.getRouter().navTo("login");
    },

    // Cycles first, because the reviews and dashboard depend on the selected one.
    loadAll: async function () {
      const cycles = await this.send("api/cycles", "GET");
      if (!cycles) {
        return;
      }
      const model = this.model();
      model.setProperty("/cycles", cycles);
      if (!model.getProperty("/cycleId") && cycles.length) {
        model.setProperty("/cycleId", String(cycles[0].id));
      }
      const query = "?cycle=" + model.getProperty("/cycleId");
      const reviews = await this.send("api/reviews" + query, "GET");
      if (reviews) {
        model.setProperty("/reviews", reviews);
      }
      if (model.getProperty("/user/role") !== "EMPLOYEE") {
        const dashboard = await this.send("api/dashboard" + query, "GET");
        if (dashboard) {
          model.setProperty("/dashboard", dashboard);
        }
      }
    },

    loadReview: async function (id) {
      this.model().setProperty("/review", {});
      this.model().setProperty("/newGoal", {});
      this.model().setProperty("/note", "");
      this.showReview(await this.send("api/reviews/" + id, "GET"));
    },

    showReview: function (review) {
      if (!review) {
        return false;
      }
      // The selects need text keys, and an empty key means "not rated".
      review.goals.forEach((goal) => {
        goal.self_rating = goal.self_rating ? String(goal.self_rating) : "";
        goal.manager_rating = goal.manager_rating ? String(goal.manager_rating) : "";
      });
      this.model().setProperty("/review", review);
      return true;
    },

    send: async function (url, method, body) {
      try {
        const headers = { "Content-Type": "application/json" };
        if (this._token) {
          headers.Authorization = "Bearer " + this._token;
        }
        const response = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
        const data = await response.json();
        if (!response.ok) {
          MessageToast.show(data.error);
          if (response.status === 401 && this._token) {
            this.reset();
            this._component.getRouter().navTo("login");
          }
          return null;
        }
        return data;
      } catch (error) {
        MessageToast.show("Server not reachable");
        return null;
      }
    }
  });
});
