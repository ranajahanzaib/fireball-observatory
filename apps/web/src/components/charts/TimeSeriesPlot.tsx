import type { TimeSeriesData } from "@fireball-observatory/shared";
import type { EChartsOption } from "echarts";
import React, { useMemo, useState } from "react";
import { EChartBase } from "./EChartBase";

interface TimeSeriesPlotProps {
  data: TimeSeriesData;
  height?: string;
  showFireballs?: boolean;
}

export const TimeSeriesPlot: React.FC<TimeSeriesPlotProps> = ({
  data,
  height = "340px",
  showFireballs = true,
}) => {
  const [period, setPeriod] = useState<"daily" | "monthly" | "yearly">("monthly");
  const points = data[period];
  const option: EChartsOption = useMemo(() => {
    const dates = points.map((d) => d.date);
    const totalCounts = points.map((d) => d.total_count);
    const fireballCounts = points.map((d) => d.fireball_count);

    const series: any[] = [
      {
        name: "Total Trajectories",
        type: "line",
        data: totalCounts,
        smooth: true,
        showSymbol: false,
        lineStyle: { width: 2, color: "#38bdf8" },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(56, 189, 248, 0.4)" },
              { offset: 1, color: "rgba(56, 189, 248, 0.02)" },
            ],
          },
        },
      },
    ];

    if (showFireballs) {
      series.push({
        name: "Fireballs (≤ -4 mag)",
        type: "line",
        yAxisIndex: 1,
        data: fireballCounts,
        smooth: true,
        showSymbol: false,
        lineStyle: { width: 2, color: "#f59e0b" },
        itemStyle: { color: "#fbbf24" },
      });
    }

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "#0d1322",
        borderColor: "#2b3f6c",
        textStyle: { color: "#f1f5f9", fontSize: 12 },
        formatter: (params: any) => {
          let html = `<div class="font-sans space-y-1 p-1">`;
          html += `<div class="font-bold text-xs text-white border-b border-space-700 pb-1">${params[0].axisValue}</div>`;
          for (const item of params) {
            html += `<div class="flex items-center justify-between gap-4 text-xs">`;
            html += `<span style="color: ${item.color}">${item.seriesName}:</span>`;
            html += `<strong class="font-mono text-white">${Number(item.value).toLocaleString()}</strong>`;
            html += `</div>`;
          }
          html += `</div>`;
          return html;
        },
      },
      legend: {
        show: true,
        top: "0px",
        left: "center",
        textStyle: { color: "#94a3b8", fontSize: 11 },
      },
      grid: {
        left: "60px",
        right: showFireballs ? "60px" : "25px",
        top: "40px",
        bottom: "60px",
      },
      xAxis: {
        type: "category",
        data: dates,
        axisLabel: {
          color: "#94a3b8",
          fontFamily: "monospace",
          rotate: 35,
          interval: (_index: number, value: string) => period === "yearly"
            ? 0
            : period === "monthly"
              ? value.endsWith("-01") || value.endsWith("-07")
              : value.endsWith("-01"),
        },
        axisLine: { lineStyle: { color: "#1e2d4d" } },
        splitLine: { show: false },
      },
      yAxis: [
        {
          type: "value",
          name: "Total Trajectories",
          nameTextStyle: { color: "#94a3b8", fontSize: 10 },
          axisLabel: {
            color: "#94a3b8",
            fontFamily: "monospace",
            formatter: (v: number) =>
              v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`,
          },
          splitLine: {
            lineStyle: { color: "rgba(43, 63, 108, 0.25)", type: "dashed" },
          },
        },
        {
          type: "value",
          name: "Fireballs (≤ -4)",
          show: showFireballs,
          nameTextStyle: { color: "#f59e0b", fontSize: 10 },
          axisLabel: {
            color: "#fbbf24",
            fontFamily: "monospace",
          },
          splitLine: { show: false },
        },
      ],
      series,
      dataZoom: [
        {
          type: "slider",
          show: true,
          bottom: "5px",
          height: "16px",
          borderColor: "#1e2d4d",
          backgroundColor: "#0d1322",
          fillerColor: "rgba(56, 189, 248, 0.2)",
          handleStyle: { color: "#38bdf8" },
          textStyle: { color: "#94a3b8", fontSize: 10 },
        },
      ],
    };
  }, [points, height, showFireballs]);

  return <div>
    <div className="mb-2 flex gap-2" role="group" aria-label="Time series interval">{(["daily", "monthly", "yearly"] as const).map((value) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className={`rounded border px-3 py-1 text-xs capitalize ${period === value ? "border-cyan-500 text-cyan-300" : "border-space-700 text-slate-400"}`}>{value}</button>)}</div>
    <div role="img" aria-label={`${period} observation time series with ${points.length} periods. ${points.reduce((sum, point) => sum + point.total_count, 0).toLocaleString()} observations in total.`}>
      <EChartBase option={option} style={{ height }} />
    </div>
    <details className="mt-2 text-xs text-slate-300">
      <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">View {period} data</summary>
      <div className="mt-2 max-h-48 overflow-auto"><table className="w-full text-left"><caption className="sr-only">{period} meteor observations and fireball counts</caption><thead><tr><th scope="col">{period === "daily" ? "UTC date" : period === "monthly" ? "Month (UTC)" : "Year (UTC)"}</th><th scope="col">Observations</th>{showFireballs && <th scope="col">Fireballs (≤ -4 mag)</th>}<th scope="col">Median magnitude (mag)</th><th scope="col">Median velocity (km/s)</th><th scope="col">Median peak altitude (km)</th><th scope="col">Median duration (s)</th></tr></thead><tbody>{points.map((point) => <tr key={point.date}><th scope="row">{point.date}</th><td>{point.total_count.toLocaleString()}</td>{showFireballs && <td>{point.fireball_count.toLocaleString()}</td>}<td>{point.median_magnitude}</td><td>{point.median_velocity}</td><td>{point.median_peak_height}</td><td>{point.median_duration}</td></tr>)}</tbody></table></div>
    </details>
  </div>;
};
