sap.ui.define(["sap/ui/core/Control"], function (Control) {
  "use strict";

  const WIDTH = 480;
  const HEIGHT = 240;
  const TOP = 24;
  const BASE = 204;

  // Column chart drawn as SVG. data: [{ label, value }]
  return Control.extend("perf.review.control.ColumnChart", {
    metadata: {
      properties: {
        data: { type: "object" },
        max: { type: "float", defaultValue: 0 },
        unit: { type: "string", defaultValue: "" },
        title: { type: "string", defaultValue: "" }
      }
    },

    renderer: {
      apiVersion: 2,
      render: function (rm, chart) {
        const data = chart.getData() || [];
        const unit = chart.getUnit();
        const max = chart.getMax() || Math.max(1, ...data.map((item) => item.value));
        const slot = WIDTH / Math.max(1, data.length);
        const width = Math.min(48, slot * 0.6);

        const text = (x, y, content) => {
          rm.openStart("text").attr("x", x).attr("y", y).attr("text-anchor", "middle")
            .attr("font-size", "13").attr("fill", "var(--sapTextColor, #131e29)").openEnd();
          rm.text(content);
          rm.close("text");
        };

        rm.openStart("div", chart).openEnd();
        rm.openStart("svg").attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`).attr("width", "100%")
          .attr("role", "img").attr("aria-label", chart.getTitle()).openEnd();
        data.forEach((item, index) => {
          const x = slot * index + (slot - width) / 2;
          const height = (BASE - TOP) * item.value / max;
          const y = BASE - height;
          const round = Math.min(4, height);
          if (height > 0) {
            rm.openStart("path").attr("fill", "#257de0").attr("d",
              `M${x},${BASE} V${y + round} Q${x},${y} ${x + round},${y} H${x + width - round} ` +
              `Q${x + width},${y} ${x + width},${y + round} V${BASE} Z`).openEnd();
            rm.openStart("title").openEnd().text(`${item.label}: ${item.value}${unit}`).close("title");
            rm.close("path");
          }
          text(x + width / 2, y - 6, `${item.value}${unit}`);
          text(x + width / 2, BASE + 20, item.label);
        });
        rm.openStart("line").attr("x1", 0).attr("x2", WIDTH).attr("y1", BASE).attr("y2", BASE)
          .attr("stroke", "#c5ccd3").openEnd().close("line");
        rm.close("svg");
        rm.close("div");
      }
    }
  });
});
