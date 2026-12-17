import { roundMoney } from "@/lib/format";
import type { Installment, InstallmentStatus, Loan, LoanSummary } from "@/types";

export function addMonths(isoDate: string, months: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function monthlyPayment(loan: Loan): number {
  const rate = loan.annualRate / 100 / 12;
  return roundMoney((loan.principal * rate) / (1 - (1 + rate) ** -loan.termMonths));
}

export function buildSchedule(loan: Loan, today: string): Installment[] {
  const rate = loan.annualRate / 100 / 12;
  const payment = monthlyPayment(loan);
  let balance = loan.principal;
  let dueFound = false;

  return Array.from({ length: loan.termMonths }, (_, index) => {
    const dueDate = addMonths(loan.firstDueOn, index);
    const interest = roundMoney(balance * rate);
    const isLast = index === loan.termMonths - 1;
    const principal = isLast ? balance : roundMoney(payment - interest);
    balance = roundMoney(balance - principal);

    let status: InstallmentStatus = "Upcoming";
    if (dueDate <= today) status = "Paid";
    else if (!dueFound) {
      status = "Due";
      dueFound = true;
    }

    return {
      number: index + 1,
      dueDate,
      principal,
      interest,
      payment: roundMoney(principal + interest),
      balance,
      status,
    };
  });
}

export function summarizeLoan(loan: Loan, schedule: Installment[]): LoanSummary {
  const paid = schedule.filter((i) => i.status === "Paid");
  const principalRepaid = roundMoney(paid.reduce((sum, i) => sum + i.principal, 0));

  return {
    paidCount: paid.length,
    principalRepaid,
    interestPaid: roundMoney(paid.reduce((sum, i) => sum + i.interest, 0)),
    outstanding: roundMoney(loan.principal - principalRepaid),
    totalInterest: roundMoney(schedule.reduce((sum, i) => sum + i.interest, 0)),
    next: schedule.find((i) => i.status === "Due") ?? null,
  };
}
