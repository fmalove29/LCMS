import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { useLiveFixture } from "./live-fixture";

async function scheduleFixture(page: Parameters<typeof useLiveFixture>[0]) {
  const f = await useLiveFixture(page);
  const loan = f.state.loans[0];
  f.state.asOf = "2026-12-07";
  loan.releaseDate = "2026-12-03";
  loan.loanStatus = "Active";
  loan.principal = 53332;
  loan.interest = 0;
  loan.termDays = 4;
  loan.installments = 4;
  loan.schedule = [1, 2, 3, 4].map((number) => ({
    id: `INS-paid-${number}`,
    number,
    dueDate: `2026-12-0${number + 3}`,
    amount: 13333,
  }));
  const base = structuredClone(f.state.payments[0]);
  f.state.payments = [
    {
      ...base,
      id: "PAY-cover-two",
      amount: 26666,
      status: "Pending",
      reference: "COVER-TWO",
      allocations: loan.schedule
        .slice(0, 2)
        .map((s) => ({ loanId: loan.id, installmentId: s.id, amount: 13333 })),
    },
    {
      ...base,
      id: "PAY-partial",
      amount: 5000,
      status: "Posted",
      reference: "PARTIAL-DAY",
      allocations: [
        { loanId: loan.id, installmentId: loan.schedule[2].id, amount: 5000 },
      ],
    },
  ];
  return { f, loan };
}

test("posting 266.66 marks two daily installments paid and reversal restores unpaid rows", async ({
  page,
}) => {
  const { f, loan } = await scheduleFixture(page);
  await f.signIn();
  await page.goto(`/loans/details?id=${loan.id}`);
  const schedule = page.locator(".app-card").filter({
    has: page.getByRole("heading", {
      name: "Daily Payment Schedule",
      exact: true,
    }),
  });
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Unpaid",
      exact: true,
    }),
  ).toHaveCount(3);
  const partial = schedule.getByRole("row").filter({ hasText: "2026-12-06" });
  await expect(partial).toContainText("Partially Paid");
  await expect(partial).toContainText("₱50.00");
  await expect(partial).toContainText("₱83.33");
  await expect(partial).toContainText("Overdue");
  await page.goto("/payments/record?id=PAY-cover-two");
  await page.getByRole("button", { name: "Post payment", exact: true }).click();
  await page.getByRole("button", { name: "Confirm post", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Reverse payment", exact: true }),
  ).toBeVisible();
  await page.goto(`/loans/details?id=${loan.id}`);
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Paid",
      exact: true,
    }),
  ).toHaveCount(2);
  const first = schedule.getByRole("row").filter({ hasText: "2026-12-04" });
  await expect(first).toContainText("₱0.00");
  await expect(
    first.getByRole("cell", { name: "₱133.33", exact: true }),
  ).toHaveCount(2);
  await page
    .getByRole("combobox", { name: "Filter status", exact: true })
    .click();
  await page.getByRole("option", { name: "Paid", exact: true }).click();
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Paid",
      exact: true,
    }),
  ).toHaveCount(2);
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Partially Paid",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Unpaid",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Filter status", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Partially Paid", exact: true })
    .click();
  await expect(
    schedule.getByRole("cell", { name: "2026-12-06", exact: true }),
  ).toBeVisible();
  await expect(
    schedule.getByRole("cell", { name: "2026-12-04", exact: true }),
  ).toHaveCount(0);
  await page.goto("/payments/record?id=PAY-cover-two");
  await page
    .getByRole("button", { name: "Reverse payment", exact: true })
    .click();
  await page.getByLabel("Reversal reason").fill("Synthetic correction");
  await page
    .getByRole("button", { name: "Confirm reverse", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Reverse payment", exact: true }),
  ).toHaveCount(0);
  await page.goto(`/loans/details?id=${loan.id}`);
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Unpaid",
      exact: true,
    }),
  ).toHaveCount(3);
  expect(f.commands.map((c) => c.p_action)).toEqual([
    "payment.post",
    "payment.reverse",
  ]);
});

for (const theme of ["light", "dark"] as const) {
  test(`customer payment schedule stays readable on mobile in ${theme} mode`, async ({
    page,
  }) => {
    const { f, loan } = await scheduleFixture(page);
    f.state.isStaff = false;
    f.state.isOwner = false;
    f.state.payments[0].status = "Posted";
    await page.addInitScript(
      (value) => localStorage.setItem("theme", value),
      theme,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await f.signIn();
    await page.goto(`/loans/details?id=${loan.id}`);
    const card = page.locator(".app-card").filter({
      has: page.getByRole("heading", {
        name: "Daily Payment Schedule",
        exact: true,
      }),
    });
    await expect(
      card.getByRole("article").filter({ hasText: "2026-12-04" }),
    ).toContainText("Paid");
    await expect(
      card.getByRole("article").filter({ hasText: "2026-12-06" }),
    ).toContainText("Partially Paid");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(
      (await new AxeBuilder({ page }).include("main").analyze()).violations,
    ).toEqual([]);
    await card.screenshot({
      path: test.info().outputPath(`installment-payments-${theme}-mobile.png`),
    });
  });
}

test("overview schedule shows the same paid and partial markers", async ({
  page,
}) => {
  const { f } = await scheduleFixture(page);
  f.state.payments[0].status = "Posted";
  await f.signIn();
  await page.goto("/dashboard");
  const schedule = page.locator(".app-card").filter({
    has: page.getByRole("heading", {
      name: "Daily payment schedule",
      exact: true,
    }),
  });
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Paid",
      exact: true,
    }),
  ).toHaveCount(2);
  await expect(
    schedule.getByRole("cell", {
      name: "Installment payment status: Partially Paid",
      exact: true,
    }),
  ).toHaveCount(1);
});
