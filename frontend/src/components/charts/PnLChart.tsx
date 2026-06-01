"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface PnLDataPoint {
  date: string;
  pnl: number;
}

interface PnLChartProps {
  data?: PnLDataPoint[];
  height?: number;
}

const DEFAULT_DATA: PnLDataPoint[] = [
  { date: "Jan", pnl: 0 },
  { date: "Feb", pnl: 2500 },
  { date: "Mar", pnl: 1800 },
  { date: "Apr", pnl: 4200 },
  { date: "May", pnl: 3100 },
  { date: "Jun", pnl: 5800 },
  { date: "Jul", pnl: 4900 },
  { date: "Aug", pnl: 7200 },
  { date: "Sep", pnl: 6500 },
  { date: "Oct", pnl: 8900 },
  { date: "Nov", pnl: 9400 },
  { date: "Dec", pnl: 11200 },
];

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) => {
  if (active && payload && payload.length) {
    const value = payload[0].value;
    return (
      <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-lg">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm font-semibold ${value >= 0 ? "text-green-400" : "text-red-400"}`}>
          {formatCurrency(value)}
        </p>
      </div>
    );
  }
  return null;
};

export function PnLChart({ data = DEFAULT_DATA, height = 200 }: PnLChartProps) {
  const isProfit = data.length > 0 && data[data.length - 1].pnl >= 0;
  const color = isProfit ? "#22c55e" : "#ef4444";

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
        <defs>
          <linearGradient id="pnlGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="date"
          tick={{ fill: "#64748b", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#64748b", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="pnl"
          stroke={color}
          strokeWidth={2}
          fill="url(#pnlGradient)"
          dot={false}
          activeDot={{ r: 4, fill: color }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
