function stripBom(text: string): string {
  if (text.charCodeAt(0) === 0xfeff) {
    return text.slice(1);
  }
  return text;
}

function firstLineForDelimiterDetection(text: string): string {
  const normalized = stripBom(text);
  const idx = normalized.search(/\r?\n/);
  return idx === -1 ? normalized : normalized.slice(0, idx);
}

/** Count delimiters outside double-quoted regions on one physical line. */
function countDelimitersOutsideQuotes(line: string, delimiter: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && c === delimiter) {
      count += 1;
    }
  }
  return count;
}

export function detectHlSurveyDelimiter(firstPhysicalLine: string): "," | "\t" | ";" {
  const line = firstPhysicalLine.trimStart();
  const tabs = countDelimitersOutsideQuotes(line, "\t");
  const commas = countDelimitersOutsideQuotes(line, ",");
  const semis = countDelimitersOutsideQuotes(line, ";");
  const m = Math.max(tabs, commas, semis);
  if (m === 0) {
    return ",";
  }
  if (semis === m) {
    return ";";
  }
  if (tabs === m) {
    return "\t";
  }
  return ",";
}

/**
 * RFC-style delimited parser (comma or tab). Supports `"` quoting and `""` escape.
 */
export function parseHlSurveyDelimitedTable(
  raw: string,
  options: { maxDataRows: number },
): { headers: string[]; rows: string[][]; truncated: boolean; totalDataRows: number } {
  const text = stripBom(raw).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (text.trim() === "") {
    return { headers: [], rows: [], truncated: false, totalDataRows: 0 };
  }
  const delimiter = detectHlSurveyDelimiter(firstLineForDelimiterDetection(text));
  const allRows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const flushField = (): void => {
    row.push(field);
    field = "";
  };
  const flushRow = (): void => {
    if (row.length === 1 && row[0].trim() === "") {
      row = [];
      return;
    }
    const meaningful = row.some((cell) => cell.trim() !== "");
    if (meaningful) {
      allRows.push(row);
    }
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
        continue;
      }
      field += c;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      continue;
    }
    if (c === delimiter) {
      flushField();
      continue;
    }
    if (c === "\n") {
      flushField();
      flushRow();
      continue;
    }
    field += c;
  }
  flushField();
  if (row.some((cell) => cell.trim() !== "")) {
    allRows.push(row);
  }

  if (allRows.length === 0) {
    return { headers: [], rows: [], truncated: false, totalDataRows: 0 };
  }

  const headerRow = allRows[0];
  const columnCount = headerRow.length;
  const headers = headerRow.map((h, idx) => {
    const t = h.trim();
    return t === "" ? `列${String(idx + 1)}` : t;
  });

  const dataRowsRaw = allRows.slice(1);
  const totalDataRows = dataRowsRaw.length;
  const max = options.maxDataRows;
  const truncated = dataRowsRaw.length > max;
  const slice = truncated ? dataRowsRaw.slice(0, max) : dataRowsRaw;

  const rows = slice.map((cells) => {
    const padded = [...cells];
    while (padded.length < columnCount) {
      padded.push("");
    }
    if (padded.length > columnCount) {
      return padded.slice(0, columnCount);
    }
    return padded;
  });

  return { headers, rows, truncated, totalDataRows };
}
