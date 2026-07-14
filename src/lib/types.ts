export type ColumnType = "numeric" | "categorical" | "datetime" | "boolean";

export type CellValue = string | number | boolean | null;

export type DataRow = Record<string, CellValue>;

export interface NumericStats {
  count: number;
  missing: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  stddev: number;
  q1: number;
  q3: number;
  iqr: number;
}

export interface ColumnMeta {
  name: string;
  type: ColumnType;
  missing: number;
  unique: number;
  /** Populated for numeric columns. */
  stats?: NumericStats;
  /** Populated for categorical / boolean columns: top value counts. */
  topValues?: { value: string; count: number }[];
}

export interface ParsedDataset {
  fileName: string;
  rows: DataRow[];
  columns: ColumnMeta[];
  rowCount: number;
}

export interface Outlier {
  column: string;
  rowIndex: number;
  value: number;
  lowerBound: number;
  upperBound: number;
}

export interface OutlierSummary {
  column: string;
  lowerBound: number;
  upperBound: number;
  count: number;
  examples: Outlier[];
}

export interface Correlation {
  a: string;
  b: string;
  coefficient: number;
}

export interface Trend {
  column: string;
  /** Slope of the least-squares line fit against row order. */
  slope: number;
  /** Coefficient of determination (0-1) describing fit strength. */
  r2: number;
  direction: "increasing" | "decreasing" | "flat";
  changePercent: number;
}

export type InsightSeverity = "info" | "warning" | "critical";

export type InsightCategory =
  | "trend"
  | "correlation"
  | "outlier"
  | "data-quality";

export interface Insight {
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  detail: string;
}

export interface DataQualityReport {
  totalCells: number;
  missingCells: number;
  missingPercent: number;
  duplicateRows: number;
  constantColumns: string[];
  highCardinalityColumns: string[];
  columnCompleteness: { column: string; completeness: number }[];
}

export interface AnalysisResult {
  outliers: OutlierSummary[];
  correlations: Correlation[];
  trends: Trend[];
  quality: DataQualityReport;
  insights: Insight[];
}
