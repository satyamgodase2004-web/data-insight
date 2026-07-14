"use client";

import Link from "next/link";
import {
  BarChart3Icon,
  LightbulbIcon,
  RotateCcwIcon,
  UploadCloudIcon,
} from "lucide-react";
import { useDataset } from "@/lib/dataset-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { DistributionPanel } from "@/components/dashboard/distribution-panel";
import { TrendPanel } from "@/components/dashboard/trend-panel";
import { CorrelationPanel } from "@/components/dashboard/correlation-panel";
import { CategoricalPanel } from "@/components/dashboard/categorical-panel";
import { QualityPanel } from "@/components/dashboard/quality-panel";
import { DataTable } from "@/components/dashboard/data-table";

export default function DashboardPage() {
  const { dataset, analysis, hydrated, clear } = useDataset();

  if (!hydrated) {
    return (
      <div className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 py-32 text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!dataset || !analysis) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-24">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BarChart3Icon className="size-7" />
            </span>
            <div>
              <h2 className="text-xl font-semibold">No data yet</h2>
              <p className="mt-1 text-muted-foreground">
                Upload a CSV or Excel file to see insights and charts.
              </p>
            </div>
            <Button
              nativeButton={false}
              render={
                <Link href="/upload">
                  <UploadCloudIcon />
                  Upload a file
                </Link>
              }
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dataset.fileName}
          </h1>
          <p className="text-sm text-muted-foreground">
            {dataset.rowCount.toLocaleString()} rows · {dataset.columns.length}{" "}
            columns
          </p>
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={
            <Link href="/upload" onClick={() => clear()}>
              <RotateCcwIcon />
              New dataset
            </Link>
          }
        />
      </div>

      <OverviewCards dataset={dataset} analysis={analysis} />

      <Tabs defaultValue="insights" className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="insights">
            <LightbulbIcon />
            Insights
          </TabsTrigger>
          <TabsTrigger value="distributions">Distributions</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="correlations">Correlations</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
        </TabsList>

        <TabsContent value="insights" className="mt-4">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <LightbulbIcon className="size-4" />
            {analysis.insights.length} automatic insight
            {analysis.insights.length === 1 ? "" : "s"} generated
          </div>
          <InsightsPanel insights={analysis.insights} />
        </TabsContent>

        <TabsContent value="distributions" className="mt-4">
          <DistributionPanel dataset={dataset} analysis={analysis} />
        </TabsContent>

        <TabsContent value="trends" className="mt-4">
          <TrendPanel dataset={dataset} analysis={analysis} />
        </TabsContent>

        <TabsContent value="correlations" className="mt-4">
          <CorrelationPanel dataset={dataset} analysis={analysis} />
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <CategoricalPanel dataset={dataset} />
        </TabsContent>

        <TabsContent value="quality" className="mt-4">
          <QualityPanel analysis={analysis} />
        </TabsContent>

        <TabsContent value="data" className="mt-4">
          <DataTable dataset={dataset} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
