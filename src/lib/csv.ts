// CSV export that opens cleanly in Excel and LibreOffice.

/** Quote a value, and neutralise text a spreadsheet would run as a formula (=, +, -, @). */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(rows: unknown[][]): string {
  // BOM so Excel reads the accents as UTF-8
  return "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
