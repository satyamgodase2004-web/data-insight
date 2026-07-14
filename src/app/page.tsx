import Link from "next/link";
import {
  ActivityIcon,
  ArrowRightIcon,
  GitCompareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
  UploadCloudIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    icon: TargetIcon,
    title: "Outlier detection",
    description:
      "Tukey's IQR fences flag anomalous values in every numeric column automatically.",
  },
  {
    icon: ActivityIcon,
    title: "Trend analysis",
    description:
      "Least-squares fits surface rising and falling metrics across your rows.",
  },
  {
    icon: GitCompareIcon,
    title: "Correlations",
    description:
      "Pearson correlations reveal which variables move together at a glance.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Data quality",
    description:
      "Missing values, duplicates, and constant columns caught before you analyze.",
  },
];

const steps = [
  {
    icon: UploadCloudIcon,
    title: "Upload",
    description: "Drag and drop a CSV or Excel file. Parsed entirely in your browser.",
  },
  {
    icon: SparklesIcon,
    title: "Analyze",
    description: "Columns are typed and statistics computed instantly on the client.",
  },
  {
    icon: ActivityIcon,
    title: "Explore",
    description: "Read auto-generated insights and interactive charts on the dashboard.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4">
      <section className="flex flex-col items-center gap-6 py-20 text-center sm:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          <SparklesIcon className="size-3.5" />
          Automatic insights, zero setup
        </span>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
          Turn raw spreadsheets into{" "}
          <span className="text-primary">instant insights</span>
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Upload a CSV or Excel file and DataInsight automatically detects
          outliers, trends, correlations, and data-quality issues — then
          visualizes it all with interactive charts. Your data never leaves the
          browser.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            nativeButton={false}
            render={
              <Link href="/upload">
                Upload a file
                <ArrowRightIcon />
              </Link>
            }
            size="lg"
          />
          <Button
            variant="outline"
            size="lg"
            nativeButton={false}
            render={<Link href="/dashboard">View dashboard</Link>}
          />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, description }) => (
          <Card key={title}>
            <CardHeader>
              <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <section className="py-20 sm:py-28">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          How it works
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, i) => (
            <Card key={title} className="relative">
              <CardContent className="flex flex-col items-start gap-3 pt-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <div className="text-sm font-semibold text-muted-foreground">
                  Step {i + 1}
                </div>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
