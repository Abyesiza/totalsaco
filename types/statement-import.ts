export interface RawStatementRowInput {
  pageNumber: number;
  rowIndex: number;
  tranDate: string;
  valueDate: string;
  description: string;
  debitRaw?: string | number | null;
  creditRaw?: string | number | null;
  balanceRaw: string | number;
  /** True when debit/credit were assigned from PDF column positions rather than guessed from text order. */
  columnsFromLayout?: boolean;
  parseNotes?: string[];
}

export interface RawStatementDocumentInput {
  fileName: string;
  accountName?: string;
  accountNumber?: string;
  currency?: string;
  branch?: string;
  statementPeriodRaw?: string;
  openingBalanceRaw?: string | number | null;
  closingBalanceRaw?: string | number | null;
  /** Footer control totals printed by some banks ("Total No. of Debits", "Total Credit Amount"). */
  statedDebitCount?: number;
  statedCreditCount?: number;
  statedTotalDebitsRaw?: string | number | null;
  statedTotalCreditsRaw?: string | number | null;
  rows: RawStatementRowInput[];
}

export type RowDirection = "DEBIT" | "CREDIT" | "UNKNOWN";

export interface ExtractedMoneyRow {
  id: string;
  pageNumber: number;
  rowIndex: number;
  /** ISO YYYY-MM-DD when the raw date was recognised, otherwise the raw value. */
  tranDate: string;
  valueDate: string;
  rawTranDate: string;
  rawValueDate: string;
  description: string;
  /** Exact amounts in minor units (cents) so balances never drift. */
  debitMinor: bigint | null;
  creditMinor: bigint | null;
  balanceMinor: bigint;
  debitMajor: number | null;
  creditMajor: number | null;
  balanceMajor: number;
  direction: RowDirection;
  amountMinor: bigint;
  amountMajor: number;
  expectedBalanceMinor: bigint | null;
  /** True when this row's balance links to another row (or the opening/closing balance), in any row order. */
  balanceMatchesPrevious: boolean | null;
  warnings: string[];
}

export interface StatementPeriod {
  startDate: string | null;
  endDate: string | null;
  raw: string | null;
}

export interface ExtractedStatementTableResult {
  fileName: string;
  accountName: string | null;
  accountNumber: string | null;
  currency: string;
  branch: string | null;
  statementPeriod: StatementPeriod;
  openingBalanceMinor: bigint;
  closingBalanceMinor: bigint;
  openingBalanceMajor: number;
  closingBalanceMajor: number;
  computedClosingMinor: bigint;
  computedClosingMajor: number;
  totalDebitsMinor: bigint;
  totalCreditsMinor: bigint;
  totalDebitsMajor: number;
  totalCreditsMajor: number;
  debitCount: number;
  creditCount: number;
  warningRowCount: number;
  reconcilesOpeningToClosing: boolean;
  rows: ExtractedMoneyRow[];
  flags: string[];
}

/** A positioned run of text on a PDF page (PDF user space: y grows upwards). */
export interface PdfTextFragment {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPageText {
  pageNumber: number;
  fragments: PdfTextFragment[];
}

export interface StatementLayoutResult {
  document: RawStatementDocumentInput;
  pageCount: number;
  mode: "columns" | "text";
  unmatchedLines: string[];
}
