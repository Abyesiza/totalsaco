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
  if (debitX === null || creditX === null || balanceX === null) return null;
  // Headers are centred over their columns, so description text starts just after the date headers end.
  const dateHeaders = line.fragments.filter((f) => /DATE/i.test(f.text));
  const descriptionLeft = dateHeaders.length ? Math.max(...dateHeaders.map((f) => f.x + f.width)) : 0;
  return { debitX, creditX, balanceX, descriptionLeft };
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
    const debitCount = /Total\s+No\.?\s+of\s+Debits\s*:?\s*([\d,]+)/i.exec(text)?.[1];
    if (debitCount) doc.statedDebitCount = Number(debitCount.replace(/,/g, ""));
    const creditCount = /Total\s+No\.?\s+of\s+Credits\s*:?\s*([\d,]+)/i.exec(text)?.[1];
    if (creditCount) doc.statedCreditCount = Number(creditCount.replace(/,/g, ""));
    const debitTotal = /Total\s+Debits?\s+amount\s*:?\s*/i.exec(text);
    if (debitTotal) doc.statedTotalDebitsRaw = AMOUNT_IN.exec(text.slice(debitTotal.index + debitTotal[0].length))?.[0] ?? null;
    const creditTotal = /Total\s+Credits?\s+amount\s*:?\s*/i.exec(text);
    if (creditTotal) doc.statedTotalCreditsRaw = AMOUNT_IN.exec(text.slice(creditTotal.index + creditTotal[0].length))?.[0] ?? null;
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
    const body = headerIndex >= 0 ? lines.slice(headerIndex + 1) : lines;
    const amountZoneStart = Math.min(columns.debitX, columns.creditX) - 40;
    const anchors: { row: RawStatementRowInput; y: number; height: number; parts: { y: number; text: string }[] }[] = [];
    const looseLines: TextLine[] = [];
    let stop = false;

    for (const line of body) {
      if (stop) break;
      if (/^Total\s+No\.?\s+of\s+(Debits|Credits)/i.test(line.text)) {
        stop = true;
        continue;
      }
      if (/^(Opening|Closing)\s+Bal/i.test(line.text) || /^Page\s+\d+/i.test(line.text)) continue;
      const row = parseColumnRow(line, columns, page.pageNumber, doc.rows.length + anchors.length);
      if (row) {
        const height = Math.max(...line.fragments.map((f) => f.height), 6);
        anchors.push({ row, y: line.y, height, parts: row.description ? [{ y: line.y, text: row.description }] : [] });
      } else if (LEADING_DATES.test(line.text)) {
        unmatchedLines.push(`p${page.pageNumber}: ${line.text}`);
      } else if (
        line.fragments[0].x >= columns.descriptionLeft - 4 &&
        line.fragments[0].x < amountZoneStart &&
        !tokenize(line).some((t) => MONEY_TOKEN.test(t.text))
      ) {
        looseLines.push(line);
      }
    }

    // Wrapped descriptions sit above and below the row's dates and amounts (which are vertically
    // centred in the cell), so each loose line belongs to the nearest dated row on the page.
    for (const line of looseLines) {
      let nearest: (typeof anchors)[number] | null = null;
      for (const anchor of anchors) {
        if (!nearest || Math.abs(anchor.y - line.y) < Math.abs(nearest.y - line.y)) nearest = anchor;
      }
      if (nearest && Math.abs(nearest.y - line.y) <= nearest.height * 2.5) {
        nearest.parts.push({ y: line.y, text: line.text });
      }
    }

    for (const anchor of anchors) {
      anchor.row.description = anchor.parts
        .sort((a, b) => b.y - a.y)
        .reduce((text, part) => (!text ? part.text : text.endsWith("-") ? `${text}${part.text}` : `${text} ${part.text}`), "")
        .trim();
      doc.rows.push(anchor.row);
    }
  }

  readMetadata(allLines, doc);
  return { document: doc, pageCount: pages.length, mode: usedColumns ? "columns" : "text", unmatchedLines };
}
