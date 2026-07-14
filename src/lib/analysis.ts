import type {
  AnalysisResult,
  CellValue,
  Correlation,
  DataQualityReport,
  DataRow,
  Insight,
  NumericStats,
  Outlier,
  OutlierSummary,
  ParsedDataset,
  Trend,
} from "./types";

const MISSING = (v: CellValue): boolean =>
  v === null || v === undefined || (typeof v === "string" && v.trim() === "");

function toNumbers(rows: DataRow[], column: string): number[] {
  const out: number[] = [];
  for (const row of rows) {
    const v = row[column];
    if (typeof v === "number" && Number.isFinite(v)) {
      out.push(v);
    } else if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v);
      if (Number.isFinite(n)) out.push(n);
    }
  }
  return out;
}

/** Quantile using linear interpolation on a sorted array. */
export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const lower = sorted[base];
  const upper = sorted[base + 1] ?? lower;
  return lower + rest * (upper - lower);
}

export function computeNumericStats(values: number[], missing: number): NumericStats {
  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = count > 0 ? sum / count : NaN;
  const variance =
    count > 0
      ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / count
      : NaN;
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  return {
    count,
    missing,
    min: sorted[0] ?? NaN,
    max: sorted[count - 1] ?? NaN,
    mean,
    median: quantile(sorted, 0.5),
    stddev: Math.sqrt(variance),
    q1,
    q3,
    iqr: q3 - q1,
  };
}

/**
 * Tukey's fences: values outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR] are outliers.
 */
export function detectOutliers(
  rows: DataRow[],
  column: string,
): OutlierSummary | null {
  const values = toNumbers(rows, column);
  if (values.length < 4) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  if (iqr === 0) return null;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;

  const outliers: Outlier[] = [];
  rows.forEach((row, rowIndex) => {
    const raw = row[column];
    const n =
      typeof raw === "number"
        ? raw
        : typeof raw === "string" && raw.trim() !== ""
          ? Number(raw)
          : NaN;
    if (Number.isFinite(n) && (n < lowerBound || n > upperBound)) {
      outliers.push({ column, rowIndex, value: n, lowerBound, upperBound });
    }
  });

  if (outliers.length === 0) return null;
  return {
    column,
    lowerBound,
    upperBound,
    count: outliers.length,
    examples: outliers
      .sort(
        (a, b) =>
          Math.abs(b.value - (q1 + q3) / 2) - Math.abs(a.value - (q1 + q3) / 2),
      )
      .slice(0, 5),
  };
}

/** Pearson correlation coefficient over paired, non-missing numeric values. */
export function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return NaN;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
    sxx += xs[i] * xs[i];
    syy += ys[i] * ys[i];
    sxy += xs[i] * ys[i];
  }
  const cov = n * sxy - sx * sy;
  const denom = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  if (denom === 0) return NaN;
  return cov / denom;
}

function pairedNumbers(
  rows: DataRow[],
  a: string,
  b: string,
): [number[], number[]] {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const row of rows) {
    const av = row[a];
    const bv = row[b];
    const an =
      typeof av === "number" ? av : typeof av === "string" ? Number(av) : NaN;
    const bn =
      typeof bv === "number" ? bv : typeof bv === "string" ? Number(bv) : NaN;
    if (Number.isFinite(an) && Number.isFinite(bn)) {
      xs.push(an);
      ys.push(bn);
    }
  }
  return [xs, ys];
}

export function computeCorrelations(
  rows: DataRow[],
  numericColumns: string[],
): Correlation[] {
  const results: Correlation[] = [];
  for (let i = 0; i < numericColumns.length; i++) {
    for (let j = i + 1; j < numericColumns.length; j++) {
      const [xs, ys] = pairedNumbers(rows, numericColumns[i], numericColumns[j]);
      const coefficient = pearson(xs, ys);
      if (Number.isFinite(coefficient)) {
        results.push({
          a: numericColumns[i],
          b: numericColumns[j],
          coefficient,
        });
      }
    }
  }
  return results.sort(
    (x, y) => Math.abs(y.coefficient) - Math.abs(x.coefficient),
  );
}

/** Least-squares linear fit of a numeric column against row order. */
export function computeTrend(rows: DataRow[], column: string): Trend | null {
  const ys: number[] = [];
  const xs: number[] = [];
  rows.forEach((row, i) => {
    const v = row[column];
    const n =
      typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
    if (Number.isFinite(n)) {
      xs.push(i);
      ys.push(n);
    }
  });
  const n = xs.length;
  if (n < 3) return null;

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  if (den === 0) return null;
  const slope = num / den;
  const intercept = meanY - slope * meanX;

  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = slope * xs[i] + intercept;
    ssRes += (ys[i] - pred) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
  }
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  const first = slope * xs[0] + intercept;
  const last = slope * xs[n - 1] + intercept;
  const changePercent = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0;

  const spread = Math.max(...ys) - Math.min(...ys);
  const direction: Trend["direction"] =
    spread === 0 || Math.abs(last - first) < spread * 0.05
      ? "flat"
      : slope > 0
        ? "increasing"
        : "decreasing";

  return { column, slope, r2, direction, changePercent };
}

export function computeQuality(dataset: ParsedDataset): DataQualityReport {
  const { rows, columns } = dataset;
  const totalCells = rows.length * columns.length;
  let missingCells = 0;
  const constantColumns: string[] = [];
  const highCardinalityColumns: string[] = [];
  const columnCompleteness: DataQualityReport["columnCompleteness"] = [];

  for (const col of columns) {
    missingCells += col.missing;
    const completeness =
      rows.length > 0 ? 1 - col.missing / rows.length : 1;
    columnCompleteness.push({ column: col.name, completeness });
    if (col.unique <= 1 && rows.length > 1) constantColumns.push(col.name);
    if (
      col.type === "categorical" &&
      rows.length > 10 &&
      col.unique >= rows.length * 0.9
    ) {
      highCardinalityColumns.push(col.name);
    }
  }

  const seen = new Set<string>();
  let duplicateRows = 0;
  for (const row of rows) {
    const key = columns.map((c) => String(row[c.name] ?? "")).join("\u0001");
    if (seen.has(key)) duplicateRows++;
    else seen.add(key);
  }

  return {
    totalCells,
    missingCells,
    missingPercent: totalCells > 0 ? (missingCells / totalCells) * 100 : 0,
    duplicateRows,
    constantColumns,
    highCardinalityColumns,
    columnCompleteness,
  };
}

let insightCounter = 0;
const makeInsight = (
  category: Insight["category"],
  severity: Insight["severity"],
  title: string,
  detail: string,
): Insight => ({
  id: `insight-${insightCounter++}`,
  category,
  severity,
  title,
  detail,
});

function generateInsights(
  dataset: ParsedDataset,
  outliers: OutlierSummary[],
  correlations: Correlation[],
  trends: Trend[],
  quality: DataQualityReport,
): Insight[] {
  const insights: Insight[] = [];
  const fmt = (n: number) =>
    Number.isInteger(n) ? n.toString() : n.toFixed(2);

  // Data quality
  if (quality.missingPercent > 0) {
    insights.push(
      makeInsight(
        "data-quality",
        quality.missingPercent > 10 ? "warning" : "info",
        `${quality.missingPercent.toFixed(1)}% of values are missing`,
        `${quality.missingCells.toLocaleString()} of ${quality.totalCells.toLocaleString()} cells are empty across the dataset.`,
      ),
    );
  }
  if (quality.duplicateRows > 0) {
    insights.push(
      makeInsight(
        "data-quality",
        "warning",
        `${quality.duplicateRows} duplicate row${quality.duplicateRows > 1 ? "s" : ""} detected`,
        "Consider de-duplicating before analysis to avoid skewed aggregates.",
      ),
    );
  }
  for (const col of quality.constantColumns) {
    insights.push(
      makeInsight(
        "data-quality",
        "info",
        `Column "${col}" has a single constant value`,
        "Constant columns carry no signal and can usually be dropped.",
      ),
    );
  }

  // Outliers
  for (const o of outliers.slice(0, 5)) {
    insights.push(
      makeInsight(
        "outlier",
        o.count > dataset.rowCount * 0.05 ? "warning" : "info",
        `${o.count} outlier${o.count > 1 ? "s" : ""} in "${o.column}"`,
        `Values outside the Tukey range [${fmt(o.lowerBound)}, ${fmt(o.upperBound)}] (1.5×IQR fences).`,
      ),
    );
  }

  // Correlations
  for (const c of correlations.filter((c) => Math.abs(c.coefficient) >= 0.7).slice(0, 5)) {
    const kind = c.coefficient > 0 ? "positive" : "negative";
    insights.push(
      makeInsight(
        "correlation",
        "info",
        `Strong ${kind} correlation: "${c.a}" ↔ "${c.b}"`,
        `Pearson r = ${c.coefficient.toFixed(2)}. These variables move together.`,
      ),
    );
  }

  // Trends
  for (const t of trends
    .filter((t) => t.direction !== "flat" && t.r2 >= 0.5)
    .slice(0, 5)) {
    insights.push(
      makeInsight(
        "trend",
        "info",
        `"${t.column}" is ${t.direction} over the dataset`,
        `Approx. ${fmt(Math.abs(t.changePercent))}% ${t.direction === "increasing" ? "rise" : "drop"} from start to end (R² = ${t.r2.toFixed(2)}).`,
      ),
    );
  }

  if (insights.length === 0) {
    insights.push(
      makeInsight(
        "data-quality",
        "info",
        "No significant issues detected",
        "The dataset looks clean: no notable outliers, missing values, or duplicate rows.",
      ),
    );
  }

  return insights;
}

export function analyzeDataset(dataset: ParsedDataset): AnalysisResult {
  insightCounter = 0;
  const numericColumns = dataset.columns
    .filter((c) => c.type === "numeric")
    .map((c) => c.name);

  const outliers = numericColumns
    .map((c) => detectOutliers(dataset.rows, c))
    .filter((o): o is OutlierSummary => o !== null);

  const correlations = computeCorrelations(dataset.rows, numericColumns);

  const trends = numericColumns
    .map((c) => computeTrend(dataset.rows, c))
    .filter((t): t is Trend => t !== null);

  const quality = computeQuality(dataset);

  const insights = generateInsights(
    dataset,
    outliers,
    correlations,
    trends,
    quality,
  );

  return { outliers, correlations, trends, quality, insights };
}

/** Bin a numeric column into a histogram for charting. */
export function histogram(
  rows: DataRow[],
  column: string,
  binCount = 12,
): { bin: string; count: number; start: number }[] {
  const values = toNumbers(rows, column);
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ bin: String(min), count: values.length, start: min }];
  const width = (max - min) / binCount;
  const bins = Array.from({ length: binCount }, (_, i) => ({
    start: min + i * width,
    count: 0,
  }));
  for (const v of values) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count++;
  }
  const fmt = (n: number) =>
    Math.abs(n) >= 1000 ? n.toFixed(0) : n.toFixed(1);
  return bins.map((b) => ({
    start: b.start,
    count: b.count,
    bin: `${fmt(b.start)}–${fmt(b.start + width)}`,
  }));
}

export { MISSING };
