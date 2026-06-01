"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  ColorType,
} from "lightweight-charts";

interface CandlestickChartProps {
  data?: CandlestickData[];
  symbol?: string;
  height?: number;
}

const DEFAULT_DATA: CandlestickData[] = [
  { time: "2024-01-01", open: 100, high: 110, low: 95, close: 107 },
  { time: "2024-01-02", open: 107, high: 115, low: 105, close: 112 },
  { time: "2024-01-03", open: 112, high: 118, low: 108, close: 109 },
  { time: "2024-01-04", open: 109, high: 113, low: 103, close: 115 },
  { time: "2024-01-05", open: 115, high: 125, low: 112, close: 120 },
  { time: "2024-01-08", open: 120, high: 127, low: 118, close: 124 },
  { time: "2024-01-09", open: 124, high: 128, low: 116, close: 118 },
  { time: "2024-01-10", open: 118, high: 122, low: 113, close: 121 },
];

export function CandlestickChart({
  data = DEFAULT_DATA,
  symbol = "RELIANCE",
  height = 300,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#94a3b8",
      },
      grid: {
        vertLines: { color: "#1e293b" },
        horzLines: { color: "#1e293b" },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: "#334155",
      },
      timeScale: {
        borderColor: "#334155",
        timeVisible: true,
      },
      width: containerRef.current.clientWidth,
      height,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderDownColor: "#ef4444",
      borderUpColor: "#22c55e",
      wickDownColor: "#ef4444",
      wickUpColor: "#22c55e",
    });

    candleSeries.setData(data);
    chart.timeScale().fitContent();

    chartRef.current = chart;
    seriesRef.current = candleSeries;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [data, height]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-foreground">{symbol}</span>
        <span className="text-xs text-muted-foreground">1D</span>
      </div>
      <div ref={containerRef} className="w-full" style={{ height }} />
    </div>
  );
}
