import type {
  ExtractedMoneyRow,
  ExtractedStatementTableResult,
  RawStatementDocumentInput,
  RawStatementRowInput,
  RowDirection,
  StatementPeriod,
} from "@/types/statement-import";

const ZERO = BigInt(0);
const DATE_PATTERN = String.raw`\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}`;
const AMOUNT_PATTERN = String.raw`\(?-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}\)?`;

export const MONEY_TOKEN = new RegExp(String.raw`^${AMOUNT_PATTERN}(?:\s?(?:CR|DR))?$`, "i");
export const LEADING_DATES = new RegExp(String.raw`^(${DATE_PATTERN})(?:\s+(${DATE_PATTERN}))?\s*(.*)$`);

/**
 * Parses money such as "10,770,405.00", "(3,000.00)", "-450.00" or "1,200.00 DR" into exact minor units.
 * Throws on malformed input; returns null for blank cells.
 */
export function parseMoneyToMinorUnits(input: string | number | null | undefined, scale = 2): bigint | null {
  if (input === null || input === undefined) return null;

  if (typeof input === "number") {
    return Number.isFinite(input) ? BigInt(Math.round(input * 10 ** scale)) : null;
  }

  let cleaned = input.replace(/\u00A0/g, " ").trim();
  let isNegative = /\bDR$/i.test(cleaned);
  cleaned = cleaned.replace(/\b(?:CR|DR)$/i, "").replace(/[A-Za-z$€£¥]/g, "").trim();

  if (!cleaned || cleaned === "-" || cleaned === "—") return null;

  if (cleaned.startsWith("(") && cleaned.endsWith(")")) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1).trim();
  } else if (cleaned.startsWith("-")) {
    isNegative = true;
    cleaned = cleaned.slice(1).trim();
  } else if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1).trim();
  }

  cleaned = cleaned.replace(/[,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error(`Invalid money value: "${input}"`);
  }

  const [wholePart, fracPart = ""] = cleaned.split(".");
  const combined = BigInt(`${wholePart}${fracPart.padEnd(scale, "0").slice(0, scale)}`);
  return isNegative ? -combined : combined;
}

export function minorUnitsToMajorNumber(minor: bigint, scale = 2): number {
  return Number(minor) / 10 ** scale;
}

function safeParseMoney(
  input: string | number | null | undefined,
  label: string,
  warnings: string[],
): bigint | null {
  try {
    return parseMoneyToMinorUnits(input);
  } catch {
    warnings.push(`Unreadable ${label}: "${input}"`);
    return null;
  }
}

function formatMinor(minor: bigint): string {
  return minorUnitsToMajorNumber(minor).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Normalises DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY or YYYY-MM-DD into ISO YYYY-MM-DD. */
export function normalizeStatementDate(rawDate: string): string | null {
  const trimmed = rawDate.trim();
  const pad = (value: string) => value.padStart(2, "0");

  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(trimmed);
  if (iso) return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;

  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(trimmed);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    if (Number(mm) > 12 || Number(dd) > 31) return null;
    return `${yyyy}-${pad(mm)}-${pad(dd)}`;
  }

  return null;
}

/** Reads periods such as "17-12-2025 To 17-12-2026" without splitting the dates on their own dashes. */
export function parseStatementPeriod(rawPeriod?: string): StatementPeriod {
  if (!rawPeriod?.trim()) return { startDate: null, endDate: null, raw: null };

  const dates = (rawPeriod.match(new RegExp(DATE_PATTERN, "g")) ?? [])
    .map(normalizeStatementDate)
    .filter((d): d is string => Boolean(d));

  return { startDate: dates[0] ?? null, endDate: dates[1] ?? null, raw: rawPeriod.trim() };
}

const SKIP_LINE =
  /^(TRAN DATE|VALUE DATE|DESCRIPTION|DEBIT|CREDIT|BALANCE|Opening Bal|Closing Bal|STATEMENT OF ACCOUNT|Page \d+)/i;

/**
 * Fallback for PDFs without detectable column headers: parses plain text lines in the
 * TRAN DATE | VALUE DATE | DESCRIPTION | DEBIT | CREDIT | BALANCE layout.
 * Two trailing amounts are ambiguous (debit or credit); extractStatementTable resolves them
 * against the running balance.
 */
export function parseRawTextLinesToRows(lines: string[], pageNumber = 1, startIndex = 0): RawStatementRowInput[] {
  const rows: RawStatementRowInput[] = [];
  const amountTail = new RegExp(String.raw`^(.*?)\s+(${AMOUNT_PATTERN})\s+(${AMOUNT_PATTERN})(?:\s+(${AMOUNT_PATTERN}))?$`);
  let current: RawStatementRowInput | null = null;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    if (!line || SKIP_LINE.test(line)) continue;

    const dated = LEADING_DATES.exec(line);
    const amounts = dated ? amountTail.exec(dated[3]) : null;

    if (dated && amounts) {
      if (current) rows.push(current);
      const [, description, amt1, amt2, amt3] = amounts;
      current = {
        pageNumber,
        rowIndex: startIndex + rows.length,
        tranDate: dated[1],
        valueDate: dated[2] ?? dated[1],
        description: description.trim(),
        debitRaw: amt1,
        creditRaw: amt3 ? amt2 : null,
        balanceRaw: amt3 ?? amt2,
      };
    } else if (current) {
      current.description = `${current.description} ${line}`.trim();
    }
  }

  if (current) rows.push(current);
  return rows;
}

/**
 * Layer 1: turns raw rows into exact money rows, resolves debit/credit placement against the
 * running balance and validates opening → closing continuity.
 */
export function extractStatementTable(input: RawStatementDocumentInput): ExtractedStatementTableResult {
  const flags: string[] = [];
  const rows: ExtractedMoneyRow[] = [];

  let openingBalanceMinor = safeParseMoney(input.openingBalanceRaw, "opening balance", flags);
  const statedClosingMinor = safeParseMoney(input.closingBalanceRaw, "closing balance", flags);

  if (openingBalanceMinor === null) {
    openingBalanceMinor = inferOpeningBalance(input.rows[0]) ?? ZERO;
    flags.push("Opening balance not found on statement; inferred from the first row");
  }

  let runningBalanceMinor = openingBalanceMinor;
  let totalDebitsMinor = ZERO;
  let totalCreditsMinor = ZERO;
  let debitCount = 0;
  let creditCount = 0;

  for (const rawRow of input.rows) {
    const warnings: string[] = [...(rawRow.parseNotes ?? [])];
    const tranDate = normalizeStatementDate(rawRow.tranDate);
    const valueDate = normalizeStatementDate(rawRow.valueDate);
    if (!tranDate) warnings.push(`Unrecognised transaction date "${rawRow.tranDate}"`);
    if (!valueDate) warnings.push(`Unrecognised value date "${rawRow.valueDate}"`);

    let debitMinor = safeParseMoney(rawRow.debitRaw, "debit", warnings);
    let creditMinor = safeParseMoney(rawRow.creditRaw, "credit", warnings);
    const statedBalanceMinor = safeParseMoney(rawRow.balanceRaw, "balance", warnings);

    // A single amount in the wrong column (text fallback, or a misaligned PDF cell) is moved
    // to the column that makes the running balance work.
    if (statedBalanceMinor !== null && (debitMinor === null) !== (creditMinor === null)) {
      const amount = (debitMinor ?? creditMinor) as bigint;
      const fitsDebit = runningBalanceMinor - amount === statedBalanceMinor;
      const fitsCredit = runningBalanceMinor + amount === statedBalanceMinor;
      if (debitMinor !== null && fitsCredit && !fitsDebit) {
        creditMinor = debitMinor;
        debitMinor = null;
        if (rawRow.columnsFromLayout) warnings.push("Amount moved from DEBIT to CREDIT to match the running balance");
      } else if (creditMinor !== null && fitsDebit && !fitsCredit) {
        debitMinor = creditMinor;
        creditMinor = null;
        if (rawRow.columnsFromLayout) warnings.push("Amount moved from CREDIT to DEBIT to match the running balance");
      }
    }

    if (debitMinor !== null && creditMinor !== null) warnings.push("Both DEBIT and CREDIT populated");
    if (debitMinor === null && creditMinor === null) warnings.push("No DEBIT or CREDIT amount");

    const expectedBalanceMinor = runningBalanceMinor - (debitMinor ?? ZERO) + (creditMinor ?? ZERO);
    const balanceMinor = statedBalanceMinor ?? expectedBalanceMinor;
    const balanceMatchesPrevious = statedBalanceMinor === null ? null : expectedBalanceMinor === statedBalanceMinor;

    if (balanceMatchesPrevious === false) {
      warnings.push(
        `Balance mismatch: expected ${formatMinor(expectedBalanceMinor)}, statement shows ${formatMinor(balanceMinor)}`,
      );
    }

    if (debitMinor !== null) {
      totalDebitsMinor += debitMinor;
      debitCount++;
    }
    if (creditMinor !== null) {
      totalCreditsMinor += creditMinor;
      creditCount++;
    }

    const direction: RowDirection =
      creditMinor !== null && (debitMinor === null || creditMinor >= debitMinor)
        ? "CREDIT"
        : debitMinor !== null
          ? "DEBIT"
          : "UNKNOWN";
    const amountMinor =
      direction === "CREDIT" ? (creditMinor ?? ZERO) : direction === "DEBIT" ? (debitMinor ?? ZERO) : ZERO;

    rows.push({
      id: `${input.fileName}:p${rawRow.pageNumber}:r${rawRow.rowIndex}`,
      pageNumber: rawRow.pageNumber,
      rowIndex: rawRow.rowIndex,
      tranDate: tranDate ?? rawRow.tranDate,
      valueDate: valueDate ?? rawRow.valueDate,
      rawTranDate: rawRow.tranDate,
      rawValueDate: rawRow.valueDate,
      description: rawRow.description.trim().replace(/\s+/g, " "),
      debitMinor,
      creditMinor,
      balanceMinor,
      debitMajor: debitMinor !== null ? minorUnitsToMajorNumber(debitMinor) : null,
      creditMajor: creditMinor !== null ? minorUnitsToMajorNumber(creditMinor) : null,
      balanceMajor: minorUnitsToMajorNumber(balanceMinor),
      direction,
      amountMinor,
      amountMajor: minorUnitsToMajorNumber(amountMinor),
      expectedBalanceMinor,
      balanceMatchesPrevious,
      warnings,
    });

    // Continue from the stated balance so one bad row does not cascade into every later row.
    runningBalanceMinor = balanceMinor;
  }

  const computedClosingMinor = openingBalanceMinor - totalDebitsMinor + totalCreditsMinor;
  let closingBalanceMinor = statedClosingMinor;
  if (closingBalanceMinor === null) {
    closingBalanceMinor = runningBalanceMinor;
    flags.push("Closing balance not found on statement; using the last row balance");
  }

  const reconcilesOpeningToClosing =
    runningBalanceMinor === closingBalanceMinor && computedClosingMinor === closingBalanceMinor;

  if (!reconcilesOpeningToClosing) {
    flags.push(
      `Closing balance ${formatMinor(closingBalanceMinor)} does not match computed balance ${formatMinor(computedClosingMinor)}`,
    );
  }

  const warningRowCount = rows.filter((r) => r.warnings.length > 0).length;
  if (warningRowCount > 0) flags.push(`${warningRowCount} row(s) need review`);
  if (rows.length === 0) flags.push("No transaction rows were found");

  return {
    fileName: input.fileName,
    accountName: input.accountName?.trim() || null,
    accountNumber: input.accountNumber?.trim() || null,
    currency: input.currency?.trim() || "UGX",
    branch: input.branch?.trim() || null,
    statementPeriod: parseStatementPeriod(input.statementPeriodRaw),
    openingBalanceMinor,
    closingBalanceMinor,
    openingBalanceMajor: minorUnitsToMajorNumber(openingBalanceMinor),
    closingBalanceMajor: minorUnitsToMajorNumber(closingBalanceMinor),
    computedClosingMinor,
    computedClosingMajor: minorUnitsToMajorNumber(computedClosingMinor),
    totalDebitsMinor,
    totalCreditsMinor,
    totalDebitsMajor: minorUnitsToMajorNumber(totalDebitsMinor),
    totalCreditsMajor: minorUnitsToMajorNumber(totalCreditsMinor),
    debitCount,
    creditCount,
    warningRowCount,
    reconcilesOpeningToClosing,
    rows,
    flags,
  };
}

/** Back-calculates the opening balance from the first row when the statement omits it. */
function inferOpeningBalance(row: RawStatementRowInput | undefined): bigint | null {
  if (!row) return null;
  try {
    const balance = parseMoneyToMinorUnits(row.balanceRaw);
    const debit = parseMoneyToMinorUnits(row.debitRaw) ?? ZERO;
    const credit = parseMoneyToMinorUnits(row.creditRaw) ?? ZERO;
    return balance === null ? null : balance + debit - credit;
  } catch {
    return null;
  }
}
