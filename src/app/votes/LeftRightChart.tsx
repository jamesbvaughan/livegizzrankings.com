"use client";

import type { ChartData, ChartOptions, Plugin } from "chart.js";
import { Chart, LineElement, LinearScale, PointElement } from "chart.js";
import { useMemo } from "react";
import { Line } from "react-chartjs-2";

import type { LeftRightPoint } from "./getLeftRightStats";

Chart.register(LinearScale);
Chart.register(PointElement);
Chart.register(LineElement);

const chartOptions: ChartOptions<"line"> = {
  responsive: true,
  animation: false,
  scales: {
    x: {
      type: "linear",
      min: 0,
      title: {
        display: true,
        text: "Number of votes",
        color: "#a8a29e",
      },
    },
    y: {
      title: {
        display: true,
        text: "Left/right ratio",
        color: "#a8a29e",
      },
      min: 0.6,
      max: 1.4,
    },
  },
};

const chartPlugins: Plugin<"line">[] = [
  {
    id: "horizontalLine",
    beforeDraw(chart) {
      const {
        ctx,
        chartArea: { left, right },
        scales: { y },
      } = chart;

      // Line at y=1
      const yPosition = y.getPixelForValue(1);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(left, yPosition);
      ctx.lineTo(right, yPosition);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#44403c";
      ctx.stroke();
      ctx.restore();
    },
  },
  {
    id: "algo-fix-line-1",
    beforeDraw(chart) {
      const {
        ctx,
        chartArea: { top, bottom },
        scales: { x },
      } = chart;

      // Line at the vote count when the fix for actually randomizing the
      // order on the vote page was implemented.
      const xPosition = x.getPixelForValue(510);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xPosition, top);
      ctx.lineTo(xPosition, bottom);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#44403c";
      ctx.stroke();
      ctx.restore();
    },
  },
];

export function LeftRightChart({ points }: { points: LeftRightPoint[] }) {
  const data = useMemo<ChartData<"line", { x: number; y: number | null }[]>>(
    () => ({
      datasets: [
        {
          label: "Ratio",
          data: points.map(({ voteCount, ratio }) => ({
            x: voteCount,
            y: ratio,
          })),
          borderColor: "red",
          pointRadius: 0,
          pointHoverRadius: 0,
          tension: 0,
        },
      ],
    }),
    [points],
  );

  return (
    <Line
      className="bg-background/70"
      data={data}
      options={chartOptions}
      plugins={chartPlugins}
    />
  );
}
