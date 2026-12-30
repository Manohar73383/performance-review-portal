sap.ui.define(["sap/ui/core/Control"], function (Control) {
  "use strict";

  // Fixed order, so a group keeps its colour when the numbers change.
  const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600"];
  const RADIUS = 70;
  const LENGTH = 2 * Math.PI * RADIUS;

  // Pie chart with a hole, plus a legend with counts and shares. data: [{ label, value }], up to 4 items.
  return Control.extend("perf.review.control.DonutChart", {
    metadata: {
      properties: {
        data: { type: "object" },
        title: { type: "string", defaultValue: "" }
      }
    },

    renderer: {
      apiVersion: 2,
      render: function (rm, chart) {
        const data = chart.getData() || [];
        const total = data.reduce((sum, item) => sum + item.value, 0);
        const share = (item) => (total ? Math.round(100 * item.value / total) : 0);
        const gap = data.filter((item) => item.value).length > 1 ? 2 : 0;

        rm.openStart("div", chart).style("display", "flex").style("flex-wrap", "wrap")
          .style("align-items", "center").style("gap", "1.5rem").openEnd();
        rm.openStart("svg").attr("viewBox", "0 0 200 200").attr("width", "200").attr("height", "200")
          .attr("role", "img").attr("aria-label", chart.getTitle()).openEnd();
        let used = 0;
        data.forEach((item, index) => {
          if (!item.value) {
            return;
          }
          const length = LENGTH * item.value / total;
          rm.openStart("circle").attr("cx", 100).attr("cy", 100).attr("r", RADIUS).attr("fill", "none")
            .attr("stroke", COLORS[index]).attr("stroke-width", 34)
            .attr("stroke-dasharray", `${length - gap} ${LENGTH - length + gap}`)
            .attr("stroke-dashoffset", -used).attr("transform", "rotate(-90 100 100)").openEnd();
          rm.openStart("title").openEnd().text(`${item.label}: ${item.value} (${share(item)}%)`).close("title");
          rm.close("circle");
          used += length;
        });
        rm.openStart("text").attr("x", 100).attr("y", 109).attr("text-anchor", "middle")
          .attr("font-size", "28").attr("fill", "var(--sapTextColor, #131e29)").openEnd().text(total).close("text");
        rm.close("svg");

        rm.openStart("div").openEnd();
        data.forEach((item, index) => {
          rm.openStart("div").style("display", "flex").style("align-items", "center")
            .style("gap", "0.5rem").style("margin", "0.4rem 0").openEnd();
          rm.openStart("span").style("width", "0.75rem").style("height", "0.75rem")
            .style("border-radius", "2px").style("background", COLORS[index]).openEnd().close("span");
          rm.openStart("span").openEnd().text(`${item.label}: ${item.value} (${share(item)}%)`).close("span");
          rm.close("div");
        });
        rm.close("div");
        rm.close("div");
      }
    }
  });
});
