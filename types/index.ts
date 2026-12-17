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
  | "plus";

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
}

export interface NextOfKin {
  name: string;
  relationship: string;
  phone: string;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  joinedOn: string;
  branch: string;
  nextOfKin: NextOfKin;
  passwordChangedOn: string;
  twoStepEnabled: boolean;
}

export type AccountType = "Savings" | "Fixed deposit" | "Share capital" | "Loan";

export interface Account {
  name: string;
  number: string;
  type: AccountType;
  annualRate: number;
  openedOn: string;
  balance: number;
}

export interface Loan {
  number: string;
  name: string;
  principal: number;
  annualRate: number;
  termMonths: number;
  disbursedOn: string;
  firstDueOn: string;
}

export type InstallmentStatus = "Paid" | "Due" | "Upcoming";

export interface Installment {
  number: number;
  dueDate: string;
  principal: number;
  interest: number;
  payment: number;
  balance: number;
  status: InstallmentStatus;
}

export interface LoanSummary {
  paidCount: number;
  principalRepaid: number;
  interestPaid: number;
  outstanding: number;
  totalInterest: number;
  next: Installment | null;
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
