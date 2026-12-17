import { LEADING_DATES, MONEY_TOKEN, parseRawTextLinesToRows } from "@/lib/statement-import/extract";
import type {
  PdfPageText,
  PdfTextFragment,
  RawStatementDocumentInput,
  RawStatementRowInput,
  StatementLayoutResult,
} from "@/types/statement-import";

interface TextLine {
  y: number;
  fragments: PdfTextFragment[];
  text: string;
}

interface ColumnLayout {
  debitX: number;
  creditX: number;
  balanceX: number;
  descriptionLeft: number;
}

type AmountColumn = "debit" | "credit" | "balance";

/** Groups fragments into visual lines (top to bottom, left to right) with a tolerance for baseline jitter. */
export function groupIntoLines(fragments: PdfTextFragment[]): TextLine[] {
  const sorted = fragments.filter((f) => f.text.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: TextLine[] = [];

  for (const fragment of sorted) {
    const tolerance = Math.max(2, fragment.height * 0.45);
    const line = lines.find((l) => Math.abs(l.y - fragment.y) <= tolerance);
    if (line) line.fragments.push(fragment);
    else lines.push({ y: fragment.y, fragments: [fragment], text: "" });
  }

  for (const line of lines) {
    line.fragments.sort((a, b) => a.x - b.x);
    line.text = joinFragments(line.fragments);
  }
  return lines.sort((a, b) => b.y - a.y);
}

function joinFragments(fragments: PdfTextFragment[]): string {
  let text = "";
  let lastEnd = -Infinity;
  for (const f of fragments) {
    const gap = f.x - lastEnd;
    text += text && gap > Math.max(1, f.height * 0.15) ? ` ${f.text}` : f.text;
    lastEnd = f.x + f.width;
  }
  return text.replace(/\s+/g, " ").trim();
}

function findColumns(line: TextLine): ColumnLayout | null {
  const upper = line.text.toUpperCase();
  if (!upper.includes("DEBIT") || !upper.includes("CREDIT") || !upper.includes("BALANCE")) return null;

  const centreOf = (word: string) => {
    const f = line.fragments.find((frag) => frag.text.toUpperCase().includes(word));
    if (!f) return null;
    // Header fragments may contain several words; locate the word inside the run proportionally.
    const index = f.text.toUpperCase().indexOf(word);
    const charWidth = f.width / Math.max(1, f.text.length);
    return f.x + charWidth * (index + word.length / 2);
  };

  const debitX = centreOf("DEBIT");
  const creditX = centreOf("CREDIT");
  const balanceX = centreOf("BALANCE");
  const descriptionFragment = line.fragments.find((f) => /DESCRIPTION|PARTICULARS|NARRATION|DETAILS/i.test(f.text));
  if (debitX === null || creditX === null || balanceX === null) return null;
  return { debitX, creditX, balanceX, descriptionLeft: descriptionFragment?.x ?? 0 };
}

function nearestColumn(fragment: PdfTextFragment, columns: ColumnLayout): AmountColumn {
  // Amounts are usually right-aligned under their header, so compare the right edge and the centre.
  const right = fragment.x + fragment.width;
  const centre = fragment.x + fragment.width / 2;
  const distance = (x: number) => Math.min(Math.abs(right - x), Math.abs(centre - x));
  const candidates: [AmountColumn, number][] = [
    ["debit", distance(columns.debitX)],
    ["credit", distance(columns.creditX)],
    ["balance", distance(columns.balanceX)],
  ];
  return candidates.sort((a, b) => a[1] - b[1])[0][0];
}

/** Splits fragments that pdf.js merged (e.g. "400,000.00 28,227,723.00") into separate tokens with estimated x. */
function tokenize(line: TextLine): PdfTextFragment[] {
  const tokens: PdfTextFragment[] = [];
  for (const f of line.fragments) {
    const parts = f.text.split(/(\s+)/);
    const charWidth = f.width / Math.max(1, f.text.length);
    let offset = 0;
    for (const part of parts) {
      if (part.trim()) {
        tokens.push({ ...f, text: part, x: f.x + offset * charWidth, width: part.length * charWidth });
      }
      offset += part.length;
    }
  }
  return tokens;
}

function parseColumnRow(
  line: TextLine,
  columns: ColumnLayout,
  pageNumber: number,
  rowIndex: number,
): RawStatementRowInput | null {
  const dated = LEADING_DATES.exec(line.text);
  if (!dated) return null;

  const tokens = tokenize(line);
  const amounts: Partial<Record<AmountColumn, string>> = {};
  const notes: string[] = [];
  const descriptionParts: string[] = [];
  const amountZoneStart = Math.min(columns.debitX, columns.creditX) - 40;
  let datesSeen = 0;
  const dateCount = dated[2] ? 2 : 1;

  for (const token of tokens) {
    if (datesSeen < dateCount && /\d[-/.]\d/.test(token.text) && LEADING_DATES.test(token.text)) {
      datesSeen++;
      continue;
    }
    if (MONEY_TOKEN.test(token.text) && token.x + token.width >= amountZoneStart) {
      const column = nearestColumn(token, columns);
      if (amounts[column]) notes.push(`Two values detected in ${column.toUpperCase()} column`);
      amounts[column] = token.text;
      continue;
    }
    descriptionParts.push(token.text);
  }

  if (!amounts.balance) return null;

  return {
    pageNumber,
    rowIndex,
    tranDate: dated[1],
    valueDate: dated[2] ?? dated[1],
    description: descriptionParts.join(" "),
    debitRaw: amounts.debit ?? null,
    creditRaw: amounts.credit ?? null,
    balanceRaw: amounts.balance,
    columnsFromLayout: true,
    parseNotes: notes,
  };
}

const LABEL_VALUE = (label: string) => new RegExp(String.raw`${label}\s*[:.]?\s*(.+)$`, "i");
const AMOUNT_IN = /\(?-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}\)?(?:\s?(?:CR|DR))?/i;

function readMetadata(lines: string[], doc: RawStatementDocumentInput): void {
  for (const text of lines) {
    const take = (label: string) => LABEL_VALUE(label).exec(text)?.[1]?.trim();

    if (doc.openingBalanceRaw == null && /Opening\s+Bal/i.test(text)) {
      doc.openingBalanceRaw = AMOUNT_IN.exec(text.replace(/^.*?Opening\s+Bal(?:ance)?\.?/i, ""))?.[0] ?? null;
    }
    if (/Closing\s+Bal/i.test(text)) {
      doc.closingBalanceRaw = AMOUNT_IN.exec(text.replace(/^.*?Closing\s+Bal(?:ance)?\.?/i, ""))?.[0] ?? doc.closingBalanceRaw;
    }
    if (!doc.accountNumber) {
      const value = take(String.raw`(?:Account|A\/C)\s*(?:No|Number|#)\.?`);
      const number = value?.match(/[\d-]{6,}/)?.[0];
      if (number) doc.accountNumber = number;
    }
    if (!doc.accountName) {
      const value = take(String.raw`(?:Account\s+Name|A\/C\s+Name|Customer\s+Name)`);
      if (value) doc.accountName = value.split(/\s{2,}|Account\s+No/i)[0].trim();
    }
    if (!doc.statementPeriodRaw && /\d.*\bto\b.*\d/i.test(text) && /(period|from|statement)/i.test(text)) {
      doc.statementPeriodRaw = text.replace(/^.*?(?=\d)/, "");
    }
    if (!doc.branch) {
      const value = take("Branch");
      if (value) doc.branch = value;
    }
    if (!doc.currency) {
      const value = take("Currency")?.match(/\b[A-Z]{3}\b/)?.[0];
      if (value) doc.currency = value;
    }
  }
}

/**
 * Turns positioned PDF text into raw statement rows. Uses the DEBIT / CREDIT / BALANCE header
 * x-positions when present (exact column placement), otherwise falls back to text-line parsing.
 */
export function layoutStatement(pages: PdfPageText[], fileName: string): StatementLayoutResult {
  const doc: RawStatementDocumentInput = { fileName, rows: [] };
  const unmatchedLines: string[] = [];
  const allLines: string[] = [];
  let columns: ColumnLayout | null = null;
  let usedColumns = false;

  for (const page of pages) {
    const lines = groupIntoLines(page.fragments);
    allLines.push(...lines.map((l) => l.text));

    const headerIndex = lines.findIndex((l) => findColumns(l));
    if (headerIndex >= 0) columns = findColumns(lines[headerIndex]);

    if (!columns) {
      doc.rows.push(...parseRawTextLinesToRows(lines.map((l) => l.text), page.pageNumber, doc.rows.length));
      continue;
    }

    usedColumns = true;
    let current: RawStatementRowInput | null = null;
    let previousY = 0;
    const body = headerIndex >= 0 ? lines.slice(headerIndex + 1) : lines;
    const amountZoneStart = Math.min(columns.debitX, columns.creditX) - 40;

    for (const line of body) {
      const lineHeight = Math.max(...line.fragments.map((f) => f.height), 6);
      const closeToPrevious = previousY - line.y <= lineHeight * 2.2;
      previousY = line.y;

      if (/^(Opening|Closing)\s+Bal/i.test(line.text) || /^Page\s+\d+/i.test(line.text)) {
        current = null;
        continue;
      }
      const row = parseColumnRow(line, columns, page.pageNumber, doc.rows.length);
      if (row) {
        doc.rows.push(row);
        current = row;
      } else if (
        current &&
        closeToPrevious &&
        line.fragments[0].x >= columns.descriptionLeft - 4 &&
        line.fragments.every((f) => f.x + f.width < amountZoneStart)
      ) {
        // Wrapped description text sits directly under the row, inside the description column.
        current.description = `${current.description} ${line.text}`.trim();
      } else if (LEADING_DATES.test(line.text)) {
        unmatchedLines.push(`p${page.pageNumber}: ${line.text}`);
        current = null;
      } else {
        current = null;
      }
    }
  }

  readMetadata(allLines, doc);
  return { document: doc, pageCount: pages.length, mode: usedColumns ? "columns" : "text", unmatchedLines };
}
