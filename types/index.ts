export type IconName =
  | "overview"
  | "accounts"
  | "loans"
  | "statements"
  | "profile"
  | "search"
  | "filter"
  | "menu"
  | "close"
  | "sortAsc"
  | "sortDesc"
  | "sortNone"
  | "download"
  | "print"
  | "arrowRight";

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
}

export interface Account {
  name: string;
  number: string;
  balance: number;
}

export type TransactionCategory =
  | "Contribution"
  | "Loan repayment"
  | "Loan disbursement"
  | "Dividend"
  | "Interest"
  | "Withdrawal"
  | "Fee";

export interface Transaction {
  ref: string;
  date: string;
  description: string;
  category: TransactionCategory;
  amount: number;
}

export interface StatementLine extends Transaction {
  balance: number;
}

export interface FlowTotals {
  moneyIn: number;
  moneyOut: number;
  net: number;
}

export interface Statement extends FlowTotals {
  lines: StatementLine[];
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
}

export interface StatementFile {
  id: string;
  period: string;
  account: string;
  generatedOn: string;
  pages: number;
}

export interface SavingsGoal {
  label: string;
  saved: number;
  target: number;
}

export interface Dividend {
  year: number;
  rate: number;
  paidOn: string;
}
