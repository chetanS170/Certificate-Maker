import * as XLSX from 'xlsx';
import type { CertificateFields } from '../types/certificate';
import { escapeCsvCell, normalizeDateInput } from './certificateLogic';

export async function readSpreadsheetToCsvText(
  file: File,
): Promise<{ csvText: string; sheetName: string }> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return { csvText: text, sheetName: file.name };
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded spreadsheet has no worksheets.');
  }

  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    raw: true,
    defval: '',
  });

  if (rows.length === 0) {
    return { csvText: '', sheetName };
  }

  // Detect date column index from header so Excel serial numbers normalize cleanly to YYYY-MM-DD
  const headerCells = (rows[0] ?? []).map((cell) => String(cell ?? '').toLowerCase());
  const dateColIndex = headerCells.findIndex(
    (h) => h.includes('date') || h.includes('completed'),
  );

  const csvLines = rows
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row, rowIndex) =>
      row
        .map((cell, colIndex) => {
          if (rowIndex > 0 && colIndex === dateColIndex && cell !== '' && cell != null) {
            return escapeCsvCell(normalizeDateInput(cell));
          }
          return escapeCsvCell(String(cell ?? '').trim());
        })
        .join(','),
    );

  return { csvText: csvLines.join('\n'), sheetName };
}

export function downloadExcelTemplate(
  defaults?: Pick<CertificateFields, 'courseTitle' | 'completionDate' | 'duration'>,
): void {
  const course = defaults?.courseTitle || 'Design Systems & Interface Craft';
  const date = defaults?.completionDate || '2026-12-20';
  const duration = defaults?.duration || '24 Hours · 6 Modules';

  const data = [
    ['Recipient Name', 'Email', 'Course Title', 'Completion Date', 'Duration', 'Distinction'],
    ['Clara Lindholm', 'clara.lindholm@example.com', course, date, duration, 'With Honors'],
    ['David Okafor', 'david.okafor@example.com', course, date, duration, ''],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);
  worksheet['!cols'] = [
    { wch: 24 },
    { wch: 30 },
    { wch: 34 },
    { wch: 16 },
    { wch: 22 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Learners');
  XLSX.writeFile(workbook, 'laurel-learners-template.xlsx');
}
