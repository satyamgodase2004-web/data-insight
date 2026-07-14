"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FileSpreadsheetIcon,
  Loader2Icon,
  UploadCloudIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isSupportedFile, parseFile } from "@/lib/parse";
import { useDataset } from "@/lib/dataset-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const SAMPLE_URL = "/sample-sales.csv";

export default function UploadPage() {
  const router = useRouter();
  const { setDataset } = useDataset();
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!isSupportedFile(file)) {
        toast.error("Unsupported file type", {
          description: "Please upload a CSV, TSV, or Excel (.xlsx/.xls) file.",
        });
        return;
      }
      setIsParsing(true);
      try {
        const dataset = await parseFile(file);
        setDataset(dataset);
        toast.success("File parsed", {
          description: `${dataset.rowCount.toLocaleString()} rows × ${dataset.columns.length} columns.`,
        });
        router.push("/dashboard");
      } catch (err) {
        toast.error("Could not parse file", {
          description: err instanceof Error ? err.message : "Unknown error.",
        });
      } finally {
        setIsParsing(false);
      }
    },
    [router, setDataset],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const loadSample = useCallback(async () => {
    setIsParsing(true);
    try {
      const res = await fetch(SAMPLE_URL);
      if (!res.ok) throw new Error("Sample file not found.");
      const blob = await res.blob();
      const file = new File([blob], "sample-sales.csv", { type: "text/csv" });
      await handleFile(file);
    } catch (err) {
      toast.error("Could not load sample", {
        description: err instanceof Error ? err.message : "Unknown error.",
      });
      setIsParsing(false);
    }
  }, [handleFile]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Upload your data</h1>
        <p className="mt-2 text-muted-foreground">
          Drop a CSV, TSV, or Excel file below. Everything is processed locally
          in your browser.
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload file dropzone"
            onClick={() => !isParsing && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !isParsing) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-muted/40",
              isParsing && "pointer-events-none opacity-70",
            )}
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              {isParsing ? (
                <Loader2Icon className="size-7 animate-spin" />
              ) : (
                <UploadCloudIcon className="size-7" />
              )}
            </span>
            <div>
              <p className="text-base font-medium">
                {isParsing
                  ? "Parsing your file…"
                  : isDragging
                    ? "Drop to upload"
                    : "Drag & drop a file here"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                or click to browse — CSV, TSV, XLSX, XLS
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.xlsb,.ods"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />
          </div>

          <div className="mt-6 flex flex-col items-center gap-3">
            <p className="text-sm text-muted-foreground">
              Don&apos;t have a file handy?
            </p>
            <Button
              variant="outline"
              onClick={loadSample}
              disabled={isParsing}
            >
              <FileSpreadsheetIcon />
              Try with sample data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
