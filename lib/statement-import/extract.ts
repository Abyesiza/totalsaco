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
  /^(TRAN DATE|VALUE DATE|DESCRIPTION|DEBIT|CREDIT|BALANCE|Opening Bal|Closing Bal|STATEMENT OF ACCOUNT|Page \d+|Total No\.? of|Total (Debits?|Credits?) amount)/i;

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

/** Multiset of balances, keyed by exact minor units. */
class BalanceCounts {
  private readonly counts = new Map<string, number>();
  get(value: bigint): number {
    return this.counts.get(value.toString()) ?? 0;
  }
  add(value: bigint, by = 1): void {
    const key = value.toString();
    this.counts.set(key, (this.counts.get(key) ?? 0) + by);
  }
}

interface ParsedRow {
  raw: RawStatementRowInput;
  warnings: string[];
  tranDate: string | null;
  valueDate: string | null;
  debitMinor: bigint | null;
  creditMinor: bigint | null;
  balanceMinor: bigint | null;
}

const signedAmount = (row: ParsedRow) => (row.creditMinor ?? ZERO) - (row.debitMinor ?? ZERO);
const balanceBefore = (row: ParsedRow) => (row.balanceMinor as bigint) - signedAmount(row);

/**
 * Layer 1: turns raw rows into exact money rows and validates them against the running balance.
 *
 * Banks print rows newest-first or oldest-first and often shuffle rows that share a date (a
 * deposit's charges may appear above or below it), so rows are not checked against their
 * neighbour. Instead every row's "balance before" must be produced by exactly one other row (or
 * the opening balance) and its balance must be consumed by exactly one other row (or the closing
 * balance). That proves the rows form one unbroken chain in some order, and pinpoints missing,
 * misread or duplicated rows.
 */
export function extractStatementTable(input: RawStatementDocumentInput): ExtractedStatementTableResult {
  const flags: string[] = [];

  const parsed: ParsedRow[] = input.rows.map((raw) => {
    const warnings: string[] = [...(raw.parseNotes ?? [])];
    const tranDate = normalizeStatementDate(raw.tranDate);
    const valueDate = normalizeStatementDate(raw.valueDate);
    if (!tranDate) warnings.push(`Unrecognised transaction date "${raw.tranDate}"`);
    if (!valueDate) warnings.push(`Unrecognised value date "${raw.valueDate}"`);
    return {
      raw,
      warnings,
      tranDate,
      valueDate,
      debitMinor: safeParseMoney(raw.debitRaw, "debit", warnings),
      creditMinor: safeParseMoney(raw.creditRaw, "credit", warnings),
      balanceMinor: safeParseMoney(raw.balanceRaw, "balance", warnings),
    };
  });
  const withBalance = parsed.filter((row) => row.balanceMinor !== null);

  // Balances that start or end the chain: produced/consumed by no other row.
  const endings = new BalanceCounts();
  const starts = new BalanceCounts();
  for (const row of withBalance) {
    endings.add(row.balanceMinor as bigint);
    starts.add(balanceBefore(row));
  }

  let openingBalanceMinor = safeParseMoney(input.openingBalanceRaw, "opening balance", flags);
  if (openingBalanceMinor === null) {
    const unproduced = withBalance.map(balanceBefore).filter((b) => endings.get(b) === 0);
    openingBalanceMinor = unproduced.length === 1 ? unproduced[0] : (inferOpeningBalance(input.rows[0]) ?? ZERO);
    flags.push("Opening balance not found on statement; inferred from the rows");
  }

  let closingBalanceMinor = safeParseMoney(input.closingBalanceRaw, "closing balance", flags);
  if (closingBalanceMinor === null) {
    const unconsumed = withBalance.map((r) => r.balanceMinor as bigint).filter((b) => starts.get(b) === 0);
    closingBalanceMinor = unconsumed.length === 1 ? unconsumed[0] : null;
    flags.push("Closing balance not found on statement; inferred from the rows");
  }

  // arrivals(X): ways the account reaches balance X. departures(X): ways it leaves X.
  const arrivals = new BalanceCounts();
  const departures = new BalanceCounts();
  arrivals.add(openingBalanceMinor);
  if (closingBalanceMinor !== null) departures.add(closingBalanceMinor);
  for (const row of withBalance) {
    arrivals.add(row.balanceMinor as bigint);
    departures.add(balanceBefore(row));
  }

  // A single amount in the wrong column (text fallback, or a misaligned PDF cell) is moved when
  // only the other column links the row into the chain.
  for (const row of withBalance) {
    if ((row.debitMinor === null) === (row.creditMinor === null)) continue;
    const before = balanceBefore(row);
    if (departures.get(before) <= arrivals.get(before)) continue;
    const flippedBefore = (row.balanceMinor as bigint) + signedAmount(row);
    if (arrivals.get(flippedBefore) <= departures.get(flippedBefore)) continue;

    departures.add(before, -1);
    departures.add(flippedBefore);
    [row.debitMinor, row.creditMinor] = [row.creditMinor, row.debitMinor];
    if (row.raw.columnsFromLayout) {
      row.warnings.push(
        row.creditMinor !== null
          ? "Amount moved from DEBIT to CREDIT to match the running balance"
          : "Amount moved from CREDIT to DEBIT to match the running balance",
      );
    }
  }

  const rows: ExtractedMoneyRow[] = [];
  let totalDebitsMinor = ZERO;
  let totalCreditsMinor = ZERO;
  let debitCount = 0;
  let creditCount = 0;
  let unlinkedCount = 0;

  for (const row of parsed) {
    const { raw, warnings, debitMinor, creditMinor } = row;
    if (debitMinor !== null && creditMinor !== null) warnings.push("Both DEBIT and CREDIT populated");
    if (debitMinor === null && creditMinor === null) warnings.push("No DEBIT or CREDIT amount");

    let balanceMatchesPrevious: boolean | null = null;
    if (row.balanceMinor !== null) {
      const before = balanceBefore(row);
      const after = row.balanceMinor;
      const beforeExcess = departures.get(before) - arrivals.get(before);
      const afterExcess = arrivals.get(after) - departures.get(after);
      if (beforeExcess > 0) {
        warnings.push(
          arrivals.get(before) === 0
            ? `Balance mismatch: no row ends at ${formatMinor(before)}, which this row starts from`
            : `Possible duplicate: ${departures.get(before)} rows start from balance ${formatMinor(before)}`,
        );
      }
      if (afterExcess > 0) {
        warnings.push(
          departures.get(after) === 0
            ? `Balance mismatch: no row continues from ${formatMinor(after)}`
            : `Possible duplicate: ${arrivals.get(after)} rows end at balance ${formatMinor(after)}`,
        );
      }
      balanceMatchesPrevious = beforeExcess <= 0 && afterExcess <= 0;
      if (!balanceMatchesPrevious) unlinkedCount++;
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
    const balanceMinor = row.balanceMinor ?? ZERO;

    rows.push({
      id: `${input.fileName}:p${raw.pageNumber}:r${raw.rowIndex}`,
      pageNumber: raw.pageNumber,
      rowIndex: raw.rowIndex,
      tranDate: row.tranDate ?? raw.tranDate,
      valueDate: row.valueDate ?? raw.valueDate,
      rawTranDate: raw.tranDate,
      rawValueDate: raw.valueDate,
      description: raw.description.trim().replace(/\s+/g, " "),
      debitMinor,
      creditMinor,
      balanceMinor,
      debitMajor: debitMinor !== null ? minorUnitsToMajorNumber(debitMinor) : null,
      creditMajor: creditMinor !== null ? minorUnitsToMajorNumber(creditMinor) : null,
      balanceMajor: minorUnitsToMajorNumber(balanceMinor),
      direction,
      amountMinor,
      amountMajor: minorUnitsToMajorNumber(amountMinor),
      expectedBalanceMinor: balanceMatchesPrevious ? balanceMinor : null,
      balanceMatchesPrevious,
      warnings,
    });
  }

  const computedClosingMinor = openingBalanceMinor - totalDebitsMinor + totalCreditsMinor;
  if (closingBalanceMinor === null) closingBalanceMinor = computedClosingMinor;
  const unreadableBalances = parsed.length - withBalance.length;

  if (computedClosingMinor !== closingBalanceMinor) {
    flags.push(
      `Closing balance ${formatMinor(closingBalanceMinor)} does not match computed balance ${formatMinor(computedClosingMinor)}`,
    );
  }
  if (unlinkedCount > 0) flags.push(`${unlinkedCount} row(s) do not link into the running balance`);

  const footerMismatches = checkFooterTotals(input, { debitCount, creditCount, totalDebitsMinor, totalCreditsMinor });
  flags.push(...footerMismatches);

  const reconcilesOpeningToClosing =
    computedClosingMinor === closingBalanceMinor &&
    unlinkedCount === 0 &&
    unreadableBalances === 0 &&
    footerMismatches.length === 0;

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

/** Compares extracted counts and sums with the control totals printed on the statement, when present. */
function checkFooterTotals(
  input: RawStatementDocumentInput,
  actual: { debitCount: number; creditCount: number; totalDebitsMinor: bigint; totalCreditsMinor: bigint },
): string[] {
  const mismatches: string[] = [];
  const ignored: string[] = [];
  if (input.statedDebitCount != null && input.statedDebitCount !== actual.debitCount) {
    mismatches.push(`Statement lists ${input.statedDebitCount} debits but ${actual.debitCount} were read`);
  }
  if (input.statedCreditCount != null && input.statedCreditCount !== actual.creditCount) {
    mismatches.push(`Statement lists ${input.statedCreditCount} credits but ${actual.creditCount} were read`);
  }
  const statedDebits = safeParseMoney(input.statedTotalDebitsRaw, "total debits", ignored);
  if (statedDebits !== null && statedDebits !== actual.totalDebitsMinor) {
    mismatches.push(
      `Statement total debits ${formatMinor(statedDebits)} differ from rows read ${formatMinor(actual.totalDebitsMinor)}`,
    );
  }
  const statedCredits = safeParseMoney(input.statedTotalCreditsRaw, "total credits", ignored);
  if (statedCredits !== null && statedCredits !== actual.totalCreditsMinor) {
    mismatches.push(
      `Statement total credits ${formatMinor(statedCredits)} differ from rows read ${formatMinor(actual.totalCreditsMinor)}`,
    );
  }
  return mismatches;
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