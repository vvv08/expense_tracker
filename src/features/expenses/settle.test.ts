import { describe, expect, it } from "vitest";

import { suggestPayments, type Balance } from "./settle";

const b = (username: string, balance: number): Balance => ({
  userId: username,
  username,
  balance,
});

describe("suggestPayments", () => {
  it("returns nothing when everyone is settled", () => {
    expect(suggestPayments([b("asha", 0), b("bob", 0)])).toEqual([]);
  });

  it("pays one creditor from several debtors", () => {
    expect(
      suggestPayments([b("asha", 6666), b("bob", -1333), b("carol", -5333)]),
    ).toEqual([
      { from: "carol", to: "asha", amount: 5333 },
      { from: "bob", to: "asha", amount: 1333 },
    ]);
  });

  it("splits a debtor across creditors and settles every balance", () => {
    const balances = [
      b("asha", 3000),
      b("bob", 2000),
      b("carol", -4000),
      b("dev", -1000),
    ];
    const payments = suggestPayments(balances);
    expect(payments).toEqual([
      { from: "carol", to: "asha", amount: 3000 },
      { from: "carol", to: "bob", amount: 1000 },
      { from: "dev", to: "bob", amount: 1000 },
    ]);
    const net = new Map(balances.map((x) => [x.username, x.balance]));
    for (const p of payments) {
      net.set(p.from, net.get(p.from)! + p.amount);
      net.set(p.to, net.get(p.to)! - p.amount);
    }
    expect([...net.values()].every((v) => v === 0)).toBe(true);
  });
});
