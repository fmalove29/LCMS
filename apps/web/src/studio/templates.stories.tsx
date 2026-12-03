import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DashboardPage } from "../features/dashboard";
import {
  CustomersPage,
  CustomerFormPage,
  CustomerProfilePage,
} from "../features/customers";
import {
  LoanFormPage,
  LoanApprovalPage,
  LoanReleasePage,
} from "../features/loans";
import { PaymentsPage, PaymentRecordPage } from "../features/payments";
import {
  CollectionsPage,
  ProductsPage,
  ReportsPage,
} from "../features/operations";
import { LoginPage } from "../features/settings-login";
const meta = {
  title: "Application templates",
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj;
export const Dashboard: Story = {
  render: () => (
    <div className="page-content">
      <DashboardPage />
    </div>
  ),
};
export const CustomerList: Story = {
  render: () => (
    <div className="page-content">
      <CustomersPage />
    </div>
  ),
};
export const CustomerEnrollment: Story = {
  render: () => (
    <div className="page-content">
      <CustomerFormPage />
    </div>
  ),
};
export const CustomerProfile: Story = {
  render: () => (
    <div className="page-content">
      <CustomerProfilePage />
    </div>
  ),
};
export const LoanApplication: Story = {
  render: () => (
    <div className="page-content">
      <LoanFormPage />
    </div>
  ),
};
export const Approval: Story = {
  render: () => (
    <div className="page-content">
      <LoanApprovalPage />
    </div>
  ),
};
export const Release: Story = {
  render: () => (
    <div className="page-content">
      <LoanReleasePage />
    </div>
  ),
};
export const PaymentRecording: Story = {
  render: () => (
    <div className="page-content">
      <PaymentRecordPage />
    </div>
  ),
};
export const PaymentHistory: Story = {
  render: () => (
    <div className="page-content">
      <PaymentsPage />
    </div>
  ),
};
export const Collections: Story = {
  render: () => (
    <div className="page-content">
      <CollectionsPage />
    </div>
  ),
};
export const Products: Story = {
  render: () => (
    <div className="page-content">
      <ProductsPage />
    </div>
  ),
};
export const Reports: Story = {
  render: () => (
    <div className="page-content">
      <ReportsPage />
    </div>
  ),
};
export const Login: Story = { render: () => <LoginPage /> };
