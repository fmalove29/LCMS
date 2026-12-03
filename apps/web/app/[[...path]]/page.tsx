import { PrototypePage } from "../../src/prototype-page";
export function generateStaticParams() {
  return [
    "",
    "design-system",
    "component-preview",
    "dashboard",
    "login",
    "account",
    "password-change",
    "customers",
    "customers/enrollment",
    "customers/profile",
    "loans",
    "loans/application",
    "loans/details",
    "loans/review",
    "loans/approval",
    "loans/approved",
    "loans/release",
    "loans/active",
    "loans/completed",
    "payments",
    "payments/record",
    "collections",
    "collections/upcoming",
    "collections/overdue",
    "products",
    "orders",
    "inventory",
    "products/brands",
    "products/categories",
    "reports",
    "reports/loans",
    "reports/aging",
    "reports/statement",
    "settings",
    "settings/loan-plans",
    "settings/users",
    "settings/roles",
  ].map((path) => ({ path: path ? path.split("/") : [] }));
}
export const dynamicParams = false;
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path } = await params;
  return <PrototypePage route={(path ?? []).join("/")} />;
}
