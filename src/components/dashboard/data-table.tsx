"use client";

import { useState } from "react";
import type { ParsedDataset } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PAGE = 25;

const typeColor: Record<string, string> = {
  numeric: "text-emerald-600 dark:text-emerald-400",
  categorical: "text-indigo-600 dark:text-indigo-400",
  datetime: "text-amber-600 dark:text-amber-400",
  boolean: "text-cyan-600 dark:text-cyan-400",
};

export function DataTable({ dataset }: { dataset: ParsedDataset }) {
  const [visible, setVisible] = useState(PAGE);
  const rows = dataset.rows.slice(0, visible);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data preview</CardTitle>
        <CardDescription>
          Showing {rows.length} of {dataset.rowCount.toLocaleString()} rows.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {dataset.columns.map((col) => (
                  <TableHead key={col.name} className="whitespace-nowrap">
                    <div className="flex flex-col">
                      <span>{col.name}</span>
                      <span
                        className={`text-[10px] font-normal ${typeColor[col.type] ?? ""}`}
                      >
                        {col.type}
                      </span>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {dataset.columns.map((col) => {
                    const v = row[col.name];
                    return (
                      <TableCell
                        key={col.name}
                        className="whitespace-nowrap tabular-nums"
                      >
                        {v === null || v === undefined || v === "" ? (
                          <Badge
                            variant="secondary"
                            className="text-muted-foreground"
                          >
                            null
                          </Badge>
                        ) : (
                          String(v)
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {visible < dataset.rowCount && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="outline"
              onClick={() => setVisible((v) => v + PAGE)}
            >
              Load more rows
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
