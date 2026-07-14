"use client";

import {
  ActivityIcon,
  GitCompareIcon,
  InfoIcon,
  ShieldCheckIcon,
  TargetIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { Insight, InsightCategory, InsightSeverity } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

const categoryIcon: Record<InsightCategory, typeof InfoIcon> = {
  trend: ActivityIcon,
  correlation: GitCompareIcon,
  outlier: TargetIcon,
  "data-quality": ShieldCheckIcon,
};

const severityStyles: Record<
  InsightSeverity,
  { badge: string; icon: string; ring: string }
> = {
  info: {
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    icon: "text-sky-500",
    ring: "border-l-sky-500",
  },
  warning: {
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: "text-amber-500",
    ring: "border-l-amber-500",
  },
  critical: {
    badge: "bg-red-500/10 text-red-600 dark:text-red-400",
    icon: "text-red-500",
    ring: "border-l-red-500",
  },
};

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {insights.map((insight) => {
        const Icon = categoryIcon[insight.category];
        const styles = severityStyles[insight.severity];
        return (
          <Card
            key={insight.id}
            className={cn("border-l-4", styles.ring)}
          >
            <CardContent className="flex gap-3 pt-6">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg",
                  styles.badge,
                )}
              >
                <Icon className={cn("size-4", styles.icon)} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{insight.title}</h3>
                  {insight.severity !== "info" && (
                    <TriangleAlertIcon className={cn("size-3.5", styles.icon)} />
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {insight.detail}
                </p>
                <span className="mt-2 inline-block text-xs font-medium text-muted-foreground/80 capitalize">
                  {insight.category.replace("-", " ")}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
