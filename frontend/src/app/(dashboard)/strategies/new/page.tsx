"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { strategiesApi } from "@/lib/api";

const ruleSchema = z.object({
  indicator: z.string().min(1),
  operator: z.string().min(1),
  value: z.coerce.number(),
  quantity: z.coerce.number().optional(),
});

const strategySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().optional(),
  symbol: z.string().min(1, "Symbol is required").toUpperCase(),
  exchange: z.string().min(1),
  strategy_type: z.string().min(1),
  entry_rules: z.array(ruleSchema).min(1, "At least one entry rule required"),
  exit_rules: z.array(ruleSchema).min(1, "At least one exit rule required"),
});

type StrategyFormData = z.infer<typeof strategySchema>;

const INDICATORS = ["price", "volume", "rsi", "macd", "ema", "sma"];
const OPERATORS = [
  { label: "Greater than (>)", value: ">" },
  { label: "Less than (<)", value: "<" },
  { label: "Greater or equal (>=)", value: ">=" },
  { label: "Less or equal (<=)", value: "<=" },
  { label: "Equals (==)", value: "==" },
];

function RuleRow({
  prefix,
  index,
  register,
  onRemove,
  setValue,
}: {
  prefix: "entry_rules" | "exit_rules";
  index: number;
  register: ReturnType<typeof useForm<StrategyFormData>>["register"];
  onRemove: () => void;
  setValue: ReturnType<typeof useForm<StrategyFormData>>["setValue"];
}) {
  return (
    <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-md">
      <select
        className="flex h-9 rounded-md border border-border bg-input px-3 py-1 text-sm flex-1"
        {...register(`${prefix}.${index}.indicator`)}
      >
        {INDICATORS.map((i) => (
          <option key={i} value={i}>
            {i.toUpperCase()}
          </option>
        ))}
      </select>
      <select
        className="flex h-9 rounded-md border border-border bg-input px-3 py-1 text-sm flex-1"
        {...register(`${prefix}.${index}.operator`)}
      >
        {OPERATORS.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>
      <Input
        type="number"
        placeholder="Value"
        className="w-28"
        {...register(`${prefix}.${index}.value`)}
      />
      {prefix === "entry_rules" && (
        <Input
          type="number"
          placeholder="Qty"
          className="w-20"
          {...register(`${prefix}.${index}.quantity`)}
        />
      )}
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onRemove}>
        <Trash2 className="h-3.5 w-3.5 text-destructive" />
      </Button>
    </div>
  );
}

export default function NewStrategyPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<StrategyFormData>({
    resolver: zodResolver(strategySchema),
    defaultValues: {
      exchange: "NSE",
      strategy_type: "intraday",
      entry_rules: [{ indicator: "price", operator: ">", value: 0, quantity: 1 }],
      exit_rules: [{ indicator: "price", operator: "<", value: 0 }],
    },
  });

  const entryFields = useFieldArray({ control, name: "entry_rules" });
  const exitFields = useFieldArray({ control, name: "exit_rules" });

  const onSubmit = async (data: StrategyFormData) => {
    setError(null);
    try {
      await strategiesApi.create(data);
      router.push("/strategies");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setError(axiosErr?.response?.data?.detail ?? "Failed to create strategy");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">New Strategy</h1>
          <p className="text-muted-foreground text-sm mt-1">Define entry and exit rules</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {error && (
          <div className="rounded-md bg-destructive/15 border border-destructive/30 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Strategy Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label>Strategy Name</Label>
                <Input placeholder="e.g. NIFTY Momentum" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Symbol</Label>
                <Input placeholder="e.g. RELIANCE" {...register("symbol")} />
                {errors.symbol && (
                  <p className="text-xs text-destructive">{errors.symbol.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Exchange</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-border bg-input px-3 py-1 text-sm"
                  {...register("exchange")}
                >
                  <option value="NSE">NSE</option>
                  <option value="BSE">BSE</option>
                  <option value="NFO">NFO</option>
                  <option value="MCX">MCX</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Strategy Type</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-border bg-input px-3 py-1 text-sm"
                  {...register("strategy_type")}
                >
                  <option value="intraday">Intraday</option>
                  <option value="swing">Swing</option>
                  <option value="positional">Positional</option>
                  <option value="scalping">Scalping</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Input placeholder="Brief description" {...register("description")} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Entry Rules */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-green-400">Entry Rules</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1 text-xs"
                onClick={() =>
                  entryFields.append({ indicator: "price", operator: ">", value: 0, quantity: 1 })
                }
              >
                <Plus className="h-3 w-3" />
                Add Rule
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-muted-foreground mb-2">
              All entry rules must be satisfied to enter a position.
            </p>
            {entryFields.fields.map((field, index) => (
              <RuleRow
                key={field.id}
                prefix="entry_rules"
                index={index}
                register={register}
                onRemove={() => entryFields.remove(index)}
                setValue={setValue}
              />
            ))}
            {errors.entry_rules && (
              <p className="text-xs text-destructive">{errors.entry_rules.message}</p>
            )}
          </CardContent>
        </Card>

        {/* Exit Rules */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-red-400">Exit Rules</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1 text-xs"
                onClick={() =>
                  exitFields.append({ indicator: "price", operator: "<", value: 0 })
                }
              >
                <Plus className="h-3 w-3" />
                Add Rule
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-muted-foreground mb-2">
              Any exit rule being satisfied will close the position.
            </p>
            {exitFields.fields.map((field, index) => (
              <RuleRow
                key={field.id}
                prefix="exit_rules"
                index={index}
                register={register}
                onRemove={() => exitFields.remove(index)}
                setValue={setValue}
              />
            ))}
            {errors.exit_rules && (
              <p className="text-xs text-destructive">{errors.exit_rules.message}</p>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create Strategy"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
