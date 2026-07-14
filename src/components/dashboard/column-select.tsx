"use client";

import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ColumnSelectProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}

export function ColumnSelect({
  value,
  options,
  onChange,
  className,
  ariaLabel,
}: ColumnSelectProps) {
  return (
    <div className={cn("relative inline-flex", className)}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
