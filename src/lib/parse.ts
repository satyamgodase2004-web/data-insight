import Papa from "papaparse";
import * as XLSX from "xlsx";
import type {
  CellValue,
  ColumnMeta,
  ColumnType,
  DataRow,
  ParsedDataset,
} from "./types";
import { computeNumericStats } from "./analysis";

const isMissing = (v: CellValue): boolean =>
  v === null || v === undefined || (typeof v === "string" && v.trim() === "");

const DATE_RE =
  /^\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?)?$|^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/;

function looksNumeric(v: string): boolean {
  const cleaned = v.replace(/[$,%\s]/g, "");
  if (cleaned === "") return false;
  return Number.isFinite(Number(cleaned));
}

function coerceNumber(v: string): number {
  return Number(v.replace(/[$,%\s]/g, ""));
}

function inferColumnType(values: CellValue[]): ColumnType {
  const present = values.filter((v) => !isMissing(v));
  if (present.length === 0) return "categorical";

  let numeric = 0;
  let bool = 0;
  let date = 0;
  for (const v of present) {
    if (typeof v === "number") {
      numeric++;
      continue;
    }
    const s = String(v).trim();
    const lower = s.toLowerCase();
    if (lower === "true" || lower === "false") bool++;
    else if (looksNumeric(s)) numeric++;
    else if (DATE_RE.test(s) || (s.length >= 6 && !Number.isNaN(Date.parse(s))))
      date++;
  }

  const n = present.length;
  if (bool / n >= 0.9) return "boolean";
  if (numeric / n >= 0.9) return "numeric";
  if (date / n >= 0.9) return "datetime";
  return "categorical";
}

function normalizeColumn(values: CellValue[], type: ColumnType): CellValue[] {
  return values.map((v) => {
    if (isMissing(v)) return null;
    if (type === "numeric") {
      if (typeof v === "number") return v;
      const n = coerceNumber(String(v));
      return Number.isFinite(n) ? n : null;
    }
    if (type === "boolean") {
      const s = String(v).trim().toLowerCase();
      if (s === "true") return true;
      if (s === "false") return false;
      return null;
    }
    return typeof v === "string" ? v.trim() : v;
  });
}

function buildDataset(
  fileName: string,
  headers: string[],
  rawRows: CellValue[][],
): ParsedDataset {
  const cleanHeaders = headers.map((h, i) =>
    h && String(h).trim() !== "" ? String(h).trim() : `Column ${i + 1}`,
  );

  // Column-major values for inference.
  const columnValues: CellValue[][] = cleanHeaders.map((_, colIdx) =>
    rawRows.map((r) => r[colIdx] ?? null),
  );

  const types = columnValues.map(inferColumnType);
  const normalized = columnValues.map((vals, i) =>
    normalizeColumn(vals, types[i]),
  );

  const rows: DataRow[] = rawRows.map((_, rowIdx) => {
    const row: DataRow = {};
    cleanHeaders.forEach((h, colIdx) => {
      row[h] = normalized[colIdx][rowIdx];
    });
    return row;
  });

  const columns: ColumnMeta[] = cleanHeaders.map((name, colIdx) => {
    const vals = normalized[colIdx];
    const present = vals.filter((v) => !isMissing(v));
    const missing = vals.length - present.length;
    const type = types[colIdx];

    const meta: ColumnMeta = {
      name,
      type,
      missing,
      unique: new Set(present.map((v) => String(v))).size,
    };

    if (type === "numeric") {
      const numbers = present.filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v),
      );
      if (numbers.length > 0) {
        meta.stats = computeNumericStats(numbers, missing);
      }
    }

    if (type === "categorical" || type === "boolean" || type === "datetime") {
      const counts = new Map<string, number>();
      for (const v of present) {
        const key = String(v);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      meta.topValues = [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }

    return meta;
  });

  return { fileName, rows, columns, rowCount: rows.length };
}

async function parseCsv(file: File): Promise<ParsedDataset> {
  const text = await file.text();
  const result = Papa.parse<Record<string, CellValue>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
    transformHeader: (h) => h.trim(),
  });

  if (result.errors.length > 0) {
    const fatal = result.errors.find((e) => e.type === "Delimiter");
    if (fatal) throw new Error(`Failed to parse CSV: ${fatal.message}`);
  }

  const headers = result.meta.fields ?? [];
  const rawRows: CellValue[][] = result.data.map((r) =>
    headers.map((h) => (r[h] ?? null) as CellValue),
  );
  if (headers.length === 0 || rawRows.length === 0) {
    throw new Error("No data rows found in file.");
  }
  return buildDataset(file.name, headers, rawRows);
}

async function parseExcel(file: File): Promise<ParsedDataset> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("No sheets found in workbook.");
  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<CellValue[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: null,
    raw: true,
  });
  if (matrix.length < 2) {
    throw new Error("Spreadsheet needs a header row and at least one data row.");
  }
  const headers = (matrix[0] as CellValue[]).map((h) => String(h ?? ""));
  const rawRows = matrix.slice(1) as CellValue[][];
  return buildDataset(file.name, headers, rawRows);
}

const CSV_EXT = /\.(csv|tsv|txt)$/i;
const EXCEL_EXT = /\.(xlsx|xls|xlsm|xlsb|ods)$/i;

export function isSupportedFile(file: File): boolean {
  return CSV_EXT.test(file.name) || EXCEL_EXT.test(file.name);
}

export async function parseFile(file: File): Promise<ParsedDataset> {
  if (EXCEL_EXT.test(file.name)) return parseExcel(file);
  if (CSV_EXT.test(file.name)) return parseCsv(file);
  throw new Error(
    "Unsupported file type. Upload a CSV, TSV, or Excel (.xlsx/.xls) file.",
  );
}
