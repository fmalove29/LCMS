"use client";
import * as React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { AppCard, AppStatePanel, AppSelect } from "../components/base";

export type AppChartDatum = {
  month: string;
  expected: number;
  collected: number;
};
export function AppChart({
  title = "Collections overview",
  description = "Expected and collected amounts in Philippine pesos.",
  data,
  kind = "area",
  state = "ready",
  expectedLabel = "Expected",
  collectedLabel = "Collected",
}: {
  title?: string;
  description?: string;
  data: AppChartDatum[];
  kind?: "line" | "area" | "bar" | "stacked" | "donut" | "sparkline";
  state?: "ready" | "loading" | "empty" | "error";
  expectedLabel?: string;
  collectedLabel?: string;
}) {
  const [period, setPeriod] = React.useState("all");
  const source = period === "recent" ? data.slice(-3) : data;
  data =
    kind === "stacked"
      ? source.map((row) => ({
          ...row,
          expected: Math.max(0, row.expected - row.collected),
        }))
      : source;
  const axes = (
    <>
      <CartesianGrid
        vertical={false}
        stroke="var(--border)"
        strokeDasharray="3 3"
      />
      <XAxis
        dataKey="month"
        axisLine={false}
        tickLine={false}
        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
      />
      <YAxis
        axisLine={false}
        tickLine={false}
        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
        tickFormatter={(value) => `₱${Number(value) / 1000}k`}
        width={55}
      />
      <Tooltip
        formatter={(value) =>
          `₱${Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`
        }
        contentStyle={{
          background: "var(--popover)",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-control)",
        }}
      />
      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
    </>
  );
  const chart =
    kind === "donut" ? (
      <PieChart>
        <Tooltip formatter={(v) => `₱${Number(v).toLocaleString()}`} />
        <Pie
          data={data.map((d) => ({ name: d.month, value: d.collected }))}
          dataKey="value"
          nameKey="name"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={3}
        >
          {data.map((d, i) => (
            <Cell key={d.month} fill={`var(--chart-${(i % 6) + 1})`} />
          ))}
        </Pie>
        <Legend />
      </PieChart>
    ) : kind === "bar" || kind === "stacked" ? (
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        {axes}
        <Bar
          name={kind === "stacked" ? "Remaining expected" : expectedLabel}
          dataKey="expected"
          stackId={kind === "stacked" ? "total" : undefined}
          fill="var(--chart-2)"
          radius={[3, 3, 0, 0]}
        />
        <Bar
          name={collectedLabel}
          dataKey="collected"
          stackId={kind === "stacked" ? "total" : undefined}
          fill="var(--chart-1)"
          radius={[3, 3, 0, 0]}
        />
      </BarChart>
    ) : kind === "line" || kind === "sparkline" ? (
      <LineChart data={data}>
        {kind !== "sparkline" && axes}
        <Line
          name={expectedLabel}
          dataKey="expected"
          stroke="var(--chart-2)"
          dot={false}
          strokeDasharray="4 4"
          isAnimationActive={false}
        />
        <Line
          name={collectedLabel}
          dataKey="collected"
          stroke="var(--chart-1)"
          dot={false}
          strokeWidth={2}
          isAnimationActive={false}
        />
      </LineChart>
    ) : (
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        {axes}
        <Area
          name={expectedLabel}
          type="linear"
          dataKey="expected"
          stroke="var(--chart-2)"
          fill="var(--chart-2)"
          fillOpacity={0.04}
          strokeDasharray="5 4"
          isAnimationActive={false}
        />
        <Area
          name={collectedLabel}
          type="linear"
          dataKey="collected"
          stroke="var(--chart-1)"
          fill="var(--chart-1)"
          fillOpacity={0.12}
          strokeWidth={2}
          isAnimationActive={false}
        />
      </AreaChart>
    );
  return (
    <AppCard
      title={title}
      description={description}
      action={
        <AppSelect
          label="Chart range"
          value={period}
          onValueChange={(e) => setPeriod(e)}
          options={[
            { value: "all", label: "All periods" },
            { value: "recent", label: "Recent periods" },
          ]}
        />
      }
    >
      {state === "ready" && data.length > 0 ? (
        <div
          className="chart-canvas"
          role="img"
          aria-label={`${title}. A data table follows.`}
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            {chart}
          </ResponsiveContainer>
        </div>
      ) : (
        <AppStatePanel
          kind={
            state === "error"
              ? "error"
              : state === "loading"
                ? "loading"
                : "empty"
          }
          title={
            state === "loading"
              ? "Loading chart"
              : state === "error"
                ? "Unable to load chart"
                : "No chart data"
          }
          description="This is a demonstration preview state."
        />
      )}
      <details className="chart-alternative">
        <summary>View chart data</summary>
        <table>
          <caption>{title} — PHP</caption>
          <thead>
            <tr>
              <th>Period</th>
              <th>
                {kind === "stacked" ? "Remaining expected" : expectedLabel}
              </th>
              <th>{collectedLabel}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month}>
                <th>{d.month}</th>
                <td>{d.expected.toLocaleString("en-PH")}</td>
                <td>{d.collected.toLocaleString("en-PH")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </AppCard>
  );
}
