import { query, queryOne } from "./db";
import { MEAL_WEIGHT, monthRange } from "./constants";

export type MemberReport = {
  id: number;
  name: string;
  active: boolean;
  breakfasts: number;
  lunches: number;
  dinners: number;
  totalMeals: number;
  mealCost: number;
  commonBillShare: number;
  totalCost: number;
  deposit: number;
  // positive = member will get money back, negative = member must pay more
  balance: number;
};

export type MonthReport = {
  month: string;
  totalMeals: number;
  totalBazar: number;
  mealRate: number;
  totalDeposit: number;
  totalCommonBills: number;
  commonBillPerMember: number;
  billSharingMembers: number;
  totalCost: number;
  cashInHand: number;
  members: MemberReport[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function buildMonthReport(month: string): Promise<MonthReport> {
  const { start, end } = monthRange(month);

  const members = await query<{
    id: number;
    name: string;
    active: number;
    breakfasts: number;
    lunches: number;
    dinners: number;
    deposit: number;
  }>(
    `SELECT m.id, m.name, m.active,
         COALESCE(ml.b, 0) AS breakfasts,
         COALESCE(ml.l, 0) AS lunches,
         COALESCE(ml.d, 0) AS dinners,
         COALESCE(dp.total, 0) AS deposit
       FROM members m
       LEFT JOIN (
         SELECT member_id, SUM(breakfast) b, SUM(lunch) l, SUM(dinner) d
         FROM meals WHERE date BETWEEN ? AND ? GROUP BY member_id
       ) ml ON ml.member_id = m.id
       LEFT JOIN (
         SELECT member_id, SUM(amount) total
         FROM deposits WHERE date BETWEEN ? AND ? GROUP BY member_id
       ) dp ON dp.member_id = m.id
       ORDER BY m.name COLLATE NOCASE`,
    [start, end, start, end]
  );

  const totalBazar =
    (await queryOne<{ s: number | null }>(`SELECT SUM(amount) s FROM bazar WHERE date BETWEEN ? AND ?`, [start, end]))
      ?.s ?? 0;

  const totalCommonBills =
    (await queryOne<{ s: number | null }>(`SELECT SUM(amount) s FROM common_bills WHERE month = ?`, [month]))?.s ?? 0;

  // Inactive members only show up if they had any activity in this month
  const relevant = members.filter(
    (m) => m.active || m.breakfasts + m.lunches + m.dinners > 0 || m.deposit > 0
  );

  const withMeals = relevant.map((m) => ({
    ...m,
    totalMeals:
      m.breakfasts * MEAL_WEIGHT.breakfast + m.lunches * MEAL_WEIGHT.lunch + m.dinners * MEAL_WEIGHT.dinner,
  }));

  const totalMeals = withMeals.reduce((s, m) => s + m.totalMeals, 0);
  const mealRate = totalMeals > 0 ? totalBazar / totalMeals : 0;

  // Common bills are split equally among active members
  const billSharingMembers = withMeals.filter((m) => m.active).length;
  const commonBillPerMember = billSharingMembers > 0 ? totalCommonBills / billSharingMembers : 0;

  const memberReports: MemberReport[] = withMeals.map((m) => {
    const mealCost = m.totalMeals * mealRate;
    const commonBillShare = m.active ? commonBillPerMember : 0;
    const totalCost = mealCost + commonBillShare;
    return {
      id: m.id,
      name: m.name,
      active: !!m.active,
      breakfasts: m.breakfasts,
      lunches: m.lunches,
      dinners: m.dinners,
      totalMeals: m.totalMeals,
      mealCost: round2(mealCost),
      commonBillShare: round2(commonBillShare),
      totalCost: round2(totalCost),
      deposit: round2(m.deposit),
      balance: round2(m.deposit - totalCost),
    };
  });

  const totalDeposit = memberReports.reduce((s, m) => s + m.deposit, 0);

  return {
    month,
    totalMeals,
    totalBazar: round2(totalBazar),
    mealRate: round2(mealRate),
    totalDeposit: round2(totalDeposit),
    totalCommonBills: round2(totalCommonBills),
    commonBillPerMember: round2(commonBillPerMember),
    billSharingMembers,
    totalCost: round2(totalBazar + totalCommonBills),
    cashInHand: round2(totalDeposit - totalBazar - totalCommonBills),
    members: memberReports,
  };
}
