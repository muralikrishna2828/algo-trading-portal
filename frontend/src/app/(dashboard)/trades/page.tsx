"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PnLChart } from "@/components/charts/PnLChart";
import { tradesApi } from "@/lib/api";
import { formatCurrency, formatPercent, getPnlColor } from "@/lib/utils";
import { format } from "date-fns";

interface Trade {
  id: number;
  symbol: string;
  exchange: string;
  buy_price: string;
  sell_price: string;
  quantity: number;
  pnl: string;
  pnl_percentage: string | null;
  charges: string | null;
  trade_date: string;
  strategy_id: number | null;
}

interface PnLSummary {
  total_pnl: string;
  today_pnl: string;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
}

export default function TradesPage() {
  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ["trades"],
    queryFn: () => tradesApi.list().then((r) => r.data),
  });

  const { data: summary } = useQuery<PnLSummary>({
    queryKey: ["pnl-summary"],
    queryFn: () => tradesApi.pnlSummary().then((r) => r.data),
  });

  const chartData = trades
    .slice()
    .reverse()
    .map((t, i) => ({
      date: format(new Date(t.trade_date), "dd MMM"),
      pnl: trades.slice(0, trades.length - i).reduce((acc, tt) => acc + parseFloat(tt.pnl), 0),
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Trade History</h1>
        <p className="text-muted-foreground text-sm mt-1">P&L analysis and trade log</p>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Total P&L</p>
              <p className={`text-xl font-bold mt-1 ${getPnlColor(summary.total_pnl)}`}>
                {formatCurrency(parseFloat(summary.total_pnl))}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Total Trades</p>
              <p className="text-xl font-bold mt-1">{summary.total_trades}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Win Rate</p>
              <p className="text-xl font-bold mt-1 text-green-400">
                {summary.win_rate.toFixed(1)}%
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">W/L</p>
              <p className="text-xl font-bold mt-1">
                <span className="text-green-400">{summary.winning_trades}</span>
                <span className="text-muted-foreground mx-1">/</span>
                <span className="text-red-400">{summary.losing_trades}</span>
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* P&L Chart */}
      {trades.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Cumulative P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <PnLChart data={chartData} height={200} />
          </CardContent>
        </Card>
      )}

      {/* Trades Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BarChart2 className="h-4 w-4" />
            Trade Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : trades.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BarChart2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No trades recorded yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Buy Price</TableHead>
                  <TableHead>Sell Price</TableHead>
                  <TableHead>P&L</TableHead>
                  <TableHead>P&L %</TableHead>
                  <TableHead>Charges</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trades.map((trade) => (
                  <TableRow key={trade.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(trade.trade_date), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold font-mono">{trade.symbol}</span>
                      <span className="text-xs text-muted-foreground ml-1">{trade.exchange}</span>
                    </TableCell>
                    <TableCell>{trade.quantity}</TableCell>
                    <TableCell>{formatCurrency(parseFloat(trade.buy_price))}</TableCell>
                    <TableCell>{formatCurrency(parseFloat(trade.sell_price))}</TableCell>
                    <TableCell className={`font-semibold ${getPnlColor(trade.pnl)}`}>
                      {formatCurrency(parseFloat(trade.pnl))}
                    </TableCell>
                    <TableCell className={getPnlColor(trade.pnl_percentage)}>
                      {trade.pnl_percentage
                        ? formatPercent(parseFloat(trade.pnl_percentage))
                        : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {trade.charges ? formatCurrency(parseFloat(trade.charges)) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
