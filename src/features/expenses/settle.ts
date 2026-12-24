export type Balance = { userId: string; username: string; balance: number };
export type SuggestedPayment = { from: string; to: string; amount: number };

/**
 * Who should pay whom to settle up. Balances are in paise (positive: owed
 * money). Repeatedly matches the largest debtor with the largest creditor,
 * which settles everyone in at most n − 1 payments.
 */
export function suggestPayments(balances: Balance[]): SuggestedPayment[] {
  const debtors = balances
    .filter((b) => b.balance < 0)
    .map((b) => ({ name: b.username, amount: -b.balance }));
  const creditors = balances
    .filter((b) => b.balance > 0)
    .map((b) => ({ name: b.username, amount: b.balance }));
  const byAmount = (
    a: { amount: number; name: string },
    b: { amount: number; name: string },
  ) => b.amount - a.amount || a.name.localeCompare(b.name);

  const payments: SuggestedPayment[] = [];
  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort(byAmount);
    creditors.sort(byAmount);
    const debtor = debtors[0]!;
    const creditor = creditors[0]!;
    const amount = Math.min(debtor.amount, creditor.amount);
    payments.push({ from: debtor.name, to: creditor.name, amount });
    debtor.amount -= amount;
    creditor.amount -= amount;
    if (debtor.amount === 0) debtors.shift();
    if (creditor.amount === 0) creditors.shift();
  }
  return payments;
}
