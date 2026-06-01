"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCw, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ordersApi } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

interface Order {
  id: number;
  symbol: string;
  exchange: string;
  transaction_type: "BUY" | "SELL";
  quantity: number;
  order_type: string;
  price: string | null;
  avg_price: string | null;
  filled_qty: number;
  status: "pending" | "open" | "complete" | "cancelled" | "rejected";
  upstox_order_id: string | null;
  created_at: string;
}

const statusVariant = (status: string): "success" | "warning" | "destructive" | "secondary" | "outline" => {
  const map: Record<string, "success" | "warning" | "destructive" | "secondary" | "outline"> = {
    complete: "success",
    open: "info" as "success",
    pending: "warning",
    cancelled: "secondary",
    rejected: "destructive",
  };
  return map[status] ?? "outline";
};

export default function OrdersPage() {
  const { data: orders = [], isLoading, refetch } = useQuery<Order[]>({
    queryKey: ["orders"],
    queryFn: () => ordersApi.list().then((r) => r.data),
    refetchInterval: 15000,
  });

  const stats = {
    total: orders.length,
    complete: orders.filter((o) => o.status === "complete").length,
    open: orders.filter((o) => o.status === "open" || o.status === "pending").length,
    cancelled: orders.filter((o) => o.status === "cancelled" || o.status === "rejected").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-muted-foreground text-sm mt-1">All order history and live status</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {Object.entries(stats).map(([key, value]) => (
          <Card key={key}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground capitalize">{key}</p>
              <p className="text-2xl font-bold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Order Book
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No orders yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Order Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Avg Price</TableHead>
                  <TableHead>Filled</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <span className="font-semibold font-mono">{order.symbol}</span>
                        <span className="text-xs text-muted-foreground ml-1">{order.exchange}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={order.transaction_type === "BUY" ? "success" : "destructive"}
                      >
                        {order.transaction_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{order.quantity}</TableCell>
                    <TableCell className="text-sm">{order.order_type}</TableCell>
                    <TableCell>{order.price ? formatCurrency(parseFloat(order.price)) : "—"}</TableCell>
                    <TableCell>
                      {order.avg_price ? formatCurrency(parseFloat(order.avg_price)) : "—"}
                    </TableCell>
                    <TableCell>{order.filled_qty}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(order.status)}>{order.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {format(new Date(order.created_at), "dd MMM HH:mm")}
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
