"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Play, Pause, GitBranch } from "lucide-react";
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
import { strategiesApi } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

interface Strategy {
  id: number;
  name: string;
  symbol: string;
  exchange: string;
  strategy_type: string;
  status: "draft" | "active" | "paused";
  created_at: string;
}

export default function StrategiesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: strategies = [], isLoading } = useQuery<Strategy[]>({
    queryKey: ["strategies"],
    queryFn: () => strategiesApi.list().then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Strategy> }) =>
      strategiesApi.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["strategies"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => strategiesApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["strategies"] }),
  });

  const toggleStatus = (strategy: Strategy) => {
    const newStatus =
      strategy.status === "active"
        ? "paused"
        : strategy.status === "paused"
        ? "active"
        : "active";
    updateMutation.mutate({ id: strategy.id, data: { status: newStatus } });
  };

  const statusVariant = (status: string) => {
    if (status === "active") return "active";
    if (status === "paused") return "paused";
    return "draft";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Strategies</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your algorithmic trading strategies
          </p>
        </div>
        <Button onClick={() => router.push("/strategies/new")} className="gap-2">
          <Plus className="h-4 w-4" />
          New Strategy
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {["total", "active", "paused"].map((type) => {
          const count =
            type === "total"
              ? strategies.length
              : strategies.filter((s) => s.status === type).length;
          return (
            <Card key={type}>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground capitalize">{type} strategies</p>
                <p className="text-2xl font-bold mt-1">{count}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            All Strategies
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : strategies.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <GitBranch className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No strategies yet</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => router.push("/strategies/new")}
              >
                Create your first strategy
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {strategies.map((strategy) => (
                  <TableRow key={strategy.id}>
                    <TableCell className="font-medium">{strategy.name}</TableCell>
                    <TableCell>
                      <span className="font-mono text-sm">
                        {strategy.symbol}:{strategy.exchange}
                      </span>
                    </TableCell>
                    <TableCell className="capitalize">{strategy.strategy_type}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(strategy.status) as "active" | "paused" | "draft"}>
                        {strategy.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(strategy.created_at), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => toggleStatus(strategy)}
                          title={strategy.status === "active" ? "Pause" : "Activate"}
                        >
                          {strategy.status === "active" ? (
                            <Pause className="h-3.5 w-3.5 text-yellow-400" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-green-400" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => router.push(`/strategies/${strategy.id}`)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            if (confirm("Delete this strategy?")) {
                              deleteMutation.mutate(strategy.id);
                            }
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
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
