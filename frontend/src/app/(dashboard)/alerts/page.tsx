"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Bell, BellOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { alertsApi } from "@/lib/api";
import { format } from "date-fns";

interface Alert {
  id: number;
  symbol: string;
  alert_type: "price" | "pnl" | "signal";
  condition: string;
  value: string;
  message: string | null;
  is_active: boolean;
  triggered_at: string | null;
  created_at: string;
}

const alertSchema = z.object({
  symbol: z.string().min(1).toUpperCase(),
  alert_type: z.enum(["price", "pnl", "signal"]),
  condition: z.enum(["above", "below", "equals", "crosses_above", "crosses_below"]),
  value: z.coerce.number(),
  message: z.string().optional(),
});

type AlertFormData = z.infer<typeof alertSchema>;

export default function AlertsPage() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery<Alert[]>({
    queryKey: ["alerts"],
    queryFn: () => alertsApi.list().then((r) => r.data),
    refetchInterval: 30000,
  });

  const createMutation = useMutation({
    mutationFn: (data: AlertFormData) => alertsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setShowForm(false);
      reset();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      alertsApi.update(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => alertsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AlertFormData>({
    resolver: zodResolver(alertSchema),
    defaultValues: { alert_type: "price", condition: "above" },
  });

  const onSubmit = (data: AlertFormData) => createMutation.mutate(data);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Alerts</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Price and signal notifications
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Alert
        </Button>
      </div>

      {/* Create Alert Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Create Alert</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Symbol</Label>
                <Input placeholder="e.g. NIFTY" {...register("symbol")} />
                {errors.symbol && (
                  <p className="text-xs text-destructive">{errors.symbol.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Alert Type</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-border bg-input px-3 py-1 text-sm"
                  {...register("alert_type")}
                >
                  <option value="price">Price</option>
                  <option value="pnl">P&L</option>
                  <option value="signal">Signal</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Condition</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-border bg-input px-3 py-1 text-sm"
                  {...register("condition")}
                >
                  <option value="above">Above</option>
                  <option value="below">Below</option>
                  <option value="equals">Equals</option>
                  <option value="crosses_above">Crosses Above</option>
                  <option value="crosses_below">Crosses Below</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Value</Label>
                <Input type="number" step="0.01" placeholder="0.00" {...register("value")} />
                {errors.value && (
                  <p className="text-xs text-destructive">{errors.value.message}</p>
                )}
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Message (optional)</Label>
                <Input placeholder="Alert notification message" {...register("message")} />
              </div>
              <div className="col-span-2 flex gap-3">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Create Alert"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Alerts Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Active Alerts ({alerts.filter((a) => a.is_active).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No alerts configured</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Triggered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert) => (
                  <TableRow key={alert.id}>
                    <TableCell className="font-mono font-semibold">{alert.symbol}</TableCell>
                    <TableCell className="capitalize">{alert.alert_type}</TableCell>
                    <TableCell className="capitalize">
                      {alert.condition.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell>₹{parseFloat(alert.value).toLocaleString("en-IN")}</TableCell>
                    <TableCell>
                      {alert.is_active ? (
                        <Badge variant="active">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {alert.triggered_at
                        ? format(new Date(alert.triggered_at), "dd MMM HH:mm")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() =>
                            toggleMutation.mutate({
                              id: alert.id,
                              is_active: !alert.is_active,
                            })
                          }
                          title={alert.is_active ? "Deactivate" : "Activate"}
                        >
                          {alert.is_active ? (
                            <BellOff className="h-3.5 w-3.5 text-yellow-400" />
                          ) : (
                            <Bell className="h-3.5 w-3.5 text-green-400" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            if (confirm("Delete this alert?")) {
                              deleteMutation.mutate(alert.id);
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
