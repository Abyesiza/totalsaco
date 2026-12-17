import { buildSchedule, monthlyPayment, summarizeLoan } from "@/lib/loans";
import type {
  Account,
  Dividend,
  Loan,
  Member,
  NavItem,
  SavingsGoal,
  StatementFile,
  Transaction,
} from "@/types";

export const TODAY = "2026-12-17";

export const SIGN_IN_HREF = "/sign-in";

export const navItems: NavItem[] = [
  { label: "Overview", href: "/", icon: "overview" },
  { label: "Accounts", href: "/accounts", icon: "accounts" },
  { label: "Loans", href: "/loans", icon: "loans" },
  { label: "Statements", href: "/statements", icon: "statements" },
  { label: "Profile", href: "/profile", icon: "profile" },
];

export const userMenuLinks: NavItem[] = [
  { label: "My profile", href: "/profile", icon: "profile" },
  { label: "Statements", href: "/statements", icon: "statements" },
];

export const member: Member = {
  id: "0041",
  firstName: "Amina",
  lastName: "Wanjiru",
  email: "amina.wanjiru@example.com",
  phone: "+256 700 000 041",
  joinedOn: "2019-03-11",
  branch: "Kampala Central",
  nextOfKin: { name: "Joseph Wanjiru", relationship: "Spouse", phone: "+256 700 000 042" },
  passwordChangedOn: "2026-08-02",
  twoStepEnabled: true,
};

export const loan: Loan = {
  number: "LN-0041-0930",
  name: "Development loan",
  principal: 200_000,
  annualRate: 12,
  termMonths: 18,
  disbursedOn: "2026-09-22",
  firstDueOn: "2026-10-14",
};

export const loanSchedule = buildSchedule(loan, TODAY);

export const loanSummary = summarizeLoan(loan, loanSchedule);

const repayment = -monthlyPayment(loan);

export const accounts: Account[] = [
  { name: "Ordinary savings", number: "SAV-0041-2287", type: "Savings", annualRate: 4, openedOn: "2019-03-11", balance: 248_350 },
  { name: "Fixed deposit (12 mo)", number: "FXD-0041-0112", type: "Fixed deposit", annualRate: 10, openedOn: "2026-01-05", balance: 500_000 },
  { name: "Share capital", number: "SHR-0041-0007", type: "Share capital", annualRate: 0, openedOn: "2019-03-11", balance: 50_000 },
  { name: loan.name, number: loan.number, type: "Loan", annualRate: loan.annualRate, openedOn: loan.disbursedOn, balance: -loanSummary.outstanding },
];
export const transactions: Transaction[] = [
  { ref: "CNT-88120", date: "2026-12-16", description: "Monthly contribution", category: "Contribution", amount: 15_000 },
  { ref: "LRP-44017", date: "2026-12-14", description: "Loan repayment, December", category: "Loan repayment", amount: repayment },
  { ref: "DIV-2026", date: "2026-12-10", description: "Dividend payout 2026", category: "Dividend", amount: 18_420.75 },
  { ref: "WDL-30981", date: "2026-12-05", description: "Withdrawal to MTN MoMo", category: "Withdrawal", amount: -7_500 },
  { ref: "INT-11002", date: "2026-12-01", description: "Interest on fixed deposit", category: "Interest", amount: 4_166.67 },
  { ref: "FEE-00311", date: "2026-11-28", description: "Account maintenance fee", category: "Fee", amount: -100 },
  { ref: "CNT-87442", date: "2026-11-16", description: "Monthly contribution", category: "Contribution", amount: 15_000 },
  { ref: "LRP-43561", date: "2026-11-14", description: "Loan repayment, November", category: "Loan repayment", amount: repayment },
  { ref: "WDL-30410", date: "2026-11-09", description: "Withdrawal to bank account", category: "Withdrawal", amount: -25_000 },
  { ref: "INT-10877", date: "2026-11-01", description: "Interest on fixed deposit", category: "Interest", amount: 4_166.67 },
  { ref: "FEE-00298", date: "2026-10-28", description: "Account maintenance fee", category: "Fee", amount: -100 },
  { ref: "CNT-86790", date: "2026-10-16", description: "Monthly contribution", category: "Contribution", amount: 15_000 },
  { ref: "LRP-43002", date: "2026-10-14", description: "Loan repayment, October", category: "Loan repayment", amount: repayment },
  { ref: "CNT-86511", date: "2026-10-03", description: "Extra contribution", category: "Contribution", amount: 30_000 },
  { ref: "INT-10650", date: "2026-10-01", description: "Interest on fixed deposit", category: "Interest", amount: 4_166.67 },
  { ref: "LND-00930", date: "2026-09-22", description: "Development loan disbursed", category: "Loan disbursement", amount: 200_000 },
  { ref: "FEE-00285", date: "2026-09-22", description: "Loan processing fee", category: "Fee", amount: -2_000 },
  { ref: "CNT-86102", date: "2026-09-16", description: "Monthly contribution", category: "Contribution", amount: 15_000 },
  { ref: "WDL-29877", date: "2026-09-08", description: "Withdrawal to MTN MoMo", category: "Withdrawal", amount: -4_000 },
];

export const savingsGoal: SavingsGoal = {
  label: "School fees, January 2027",
  saved: 248_350,
  target: 300_000,
};

export const dividend: Dividend = {
  year: 2026,
  rate: 11.5,
  paidOn: "10 Dec 2026",
};

export const statementFiles: StatementFile[] = [
  { id: "STM-2026-11", period: "2026-11", account: "Ordinary savings", generatedOn: "2026-12-01", pages: 2 },
  { id: "STM-2026-10", period: "2026-10", account: "Ordinary savings", generatedOn: "2026-11-01", pages: 2 },
  { id: "STM-2026-09", period: "2026-09", account: "Ordinary savings", generatedOn: "2026-10-01", pages: 3 },
  { id: "STM-2026-Q3-FXD", period: "2026-09", account: "Fixed deposit (12 mo)", generatedOn: "2026-10-02", pages: 1 },
  { id: "STM-2026-11-LN", period: "2026-11", account: "Development loan", generatedOn: "2026-12-01", pages: 1 },
  { id: "STM-2026-10-LN", period: "2026-10", account: "Development loan", generatedOn: "2026-11-01", pages: 1 },
];
