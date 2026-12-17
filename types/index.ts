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
  | "arrowRight"
  | "chevronDown"
  | "signOut"
  | "plus"
  | "upload"
  | "alert"
  | "check"
  | "shield"
  | "members"
  | "edit"
  | "trash"
  | "key";

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
}

export type TransactionCategory = "Deposit" | "Withdrawal";

export interface Transaction {
  id: string;
  /** Where the transaction came from (the imported bank statement). */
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
