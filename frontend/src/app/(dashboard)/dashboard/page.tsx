"use client";

import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
  DollarSign,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PnLChart } from "@/components/charts/PnLChart";
import { CandlestickChart } from "@/components/charts/CandlestickChart";
import { dashboardApi } from "@/lib/api";
import { formatCurrency, getPnlColor } from "@/lib/utils";

interface SummaryCard {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  trend?: "up" | "down" | "neutral";
}

export default function DashboardPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => dashboardApi.summary().then((r) => r.data),
    refetchInterval: 30000,
  });

  const cards: SummaryCard[] = [
    {
      title: "Total P&L",
      value: formatCurrency(summary?.total_pnl ?? 0),
      subtitle: `Today: ${formatCurrency(summary?.today_pnl ?? 0)}`,
      icon: DollarSign,
      trend: (summary?.total_pnl ?? 0) >= 0 ? "up" : "down",
    },
    {
      title: "Open Positions",
      value: String(summary?.open_positions ?? 0),
      subtitle: "Live positions",
      icon: Activity,
      trend: "neutral",
    },
    {
      title: "Today's Trades",
      value: String(summary?.today_trades ?? 0),
      subtitle: `Total orders: ${summary?.total_orders ?? 0}`,
      icon: TrendingUp,
      trend: "neutral",
    },
    {
      title: "Margin Available",
      value: summary?.margin_available != null
        ? formatCurrency(summary.margin_available)
        : "—",
      subtitle: summary?.margin_used != null
        ? `Used: ${formatCurrency(summary.margin_used)}`
        : "Connect Upstox",
      icon: Package,
      trend: "neutral",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Overview of your trading activity
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-7 w-24 bg-muted animate-pulse rounded" />
                ) : (
                  <>
                    <div
                      className={`text-2xl font-bold ${
                        card.title === "Total P&L"
                          ? getPnlColor(summary?.total_pnl)
                          : "text-foreground"
                      }`}
                    >
                      {card.value}
                    </div>
                    {card.subtitle && (
                      <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">P&L Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <PnLChart height={220} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Market Chart</CardTitle>
          </CardHeader>
          <CardContent>
            <CandlestickChart height={220} />
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-muted-foreground">Pending Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-400">
              {isLoading ? (
                <div className="h-8 w-12 bg-muted animate-pulse rounded" />
              ) : (
                summary?.pending_orders ?? 0
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-muted-foreground">Today P&L</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <div className={`text-2xl font-bold ${getPnlColor(summary?.today_pnl)}`}>
                {formatCurrency(summary?.today_pnl ?? 0)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-muted-foreground">Market Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-sm font-medium text-green-400">NSE Open</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">9:15 AM – 3:30 PM IST</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
