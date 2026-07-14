"use client";

import {
  AlertTriangleIcon,
  Columns3Icon,
  GaugeIcon,
  RowsIcon,
} from "lucide-react";
import type { AnalysisResult, ParsedDataset } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";

interface OverviewCardsProps {
  dataset: ParsedDataset;
  analysis: AnalysisResult;
}

export function OverviewCards({ dataset, analysis }: OverviewCardsProps) {
  const numericCount = dataset.columns.filter((c) => c.type === "numeric").length;
  const totalOutliers = analysis.outliers.reduce((a, o) => a + o.count, 0);
  const qualityScore = Math.round(100 - analysis.quality.missingPercent);

  const cards = [
    {
      label: "Rows",
      value: dataset.rowCount.toLocaleString(),
      hint: `${dataset.columns.length} columns`,
      icon: RowsIcon,
      color: "text-indigo-500",
    },
    {
      label: "Numeric columns",
      value: numericCount.toString(),
      hint: `${dataset.columns.length - numericCount} non-numeric`,
      icon: Columns3Icon,
      color: "text-emerald-500",
    },
    {
      label: "Outliers found",
      value: totalOutliers.toLocaleString(),
      hint: `across ${analysis.outliers.length} column${analysis.outliers.length === 1 ? "" : "s"}`,
      icon: AlertTriangleIcon,
      color: "text-amber-500",
    },
    {
      label: "Data quality",
      value: `${qualityScore}%`,
      hint: `${analysis.quality.duplicateRows} duplicate rows`,
      icon: GaugeIcon,
      color: "text-cyan-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(({ label, value, hint, icon: Icon, color }) => (
        <Card key={label}>
          <CardContent className="flex items-start justify-between gap-2 pt-6">
            <div>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            </div>
            <Icon className={`size-5 ${color}`} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
