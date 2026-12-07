const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1qGjGea8cKHfza8-TKSY7KCivIjKYZiRngCgSWeMZ2OA/export?format=csv&gid=0';

export function parseCsv(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];

    if (inQuotes) {
      if (char === '"') {
        if (csvText[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\r') {
        if (csvText[i + 1] === '\n') {
          i++;
        }
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Fetches '시트1' cell D8 (row index 7, col index 3) from the Google Spreadsheet CSV.
 */
export async function fetchScheduleFromSheet(signal?: AbortSignal): Promise<string | null> {
  const cacheBustedUrl = `${SHEET_CSV_URL}&_=${Date.now()}`;
  const response = await fetch(cacheBustedUrl, {
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch spreadsheet: ${response.status}`);
  }

  const csvText = await response.text();
  const rows = parseCsv(csvText);
  // D8 -> 8th row (index 7), 4th column (index 3)
  const rawCellValue = rows[7]?.[3];

  if (typeof rawCellValue !== 'string') {
    return null;
  }

  const normalized = rawCellValue.replace(/\r\n/g, '\n').trim();
  return normalized.length > 0 ? normalized : null;
}
