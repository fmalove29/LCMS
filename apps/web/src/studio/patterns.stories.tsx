import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PreviewContent, defaultPreview } from "./preview-content";
import { FoundationPreview } from "./studio-page";
const meta = {
  title: "Catalog/Patterns",
  component: PreviewContent,
  tags: ["autodocs"],
  args: { section: "buttons" },
} satisfies Meta<typeof PreviewContent>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Buttons: Story = { args: { section: "buttons" } };
export const Inputs: Story = { args: { section: "inputs" } };
export const Select: Story = { args: { section: "select" } };
export const SelectDisabled: Story = {
  args: { section: "select", settings: { ...defaultPreview, disabled: true } },
};
export const SelectError: Story = {
  args: { section: "select", settings: { ...defaultPreview, error: true } },
};
export const SelectionControls: Story = {
  args: { section: "selection-controls" },
};
export const Cards: Story = { args: { section: "cards" } };
export const Badges: Story = { args: { section: "badges" } };
export const Dialogs: Story = { args: { section: "dialogs" } };
export const Sheets: Story = { args: { section: "sheets" } };
export const Tabs: Story = { args: { section: "tabs" } };
export const Feedback: Story = { args: { section: "feedback" } };
export const TopLoader: Story = { args: { section: "top-loader" } };
export const Skeleton: Story = { args: { section: "skeleton" } };
export const DataTable: Story = { args: { section: "data-tables" } };
export const Charts: Story = { args: { section: "charts" } };
export const CustomerSelector: Story = {
  args: { section: "customer-selector" },
};
export const ProductSelector: Story = { args: { section: "product-selector" } };
export const FinancialSummary: Story = {
  args: { section: "financial-summary" },
};
export const PaymentSchedule: Story = { args: { section: "payment-schedule" } };
export const ApprovalTimeline: Story = {
  args: { section: "approval-timeline" },
};
export const LoanCard: Story = { args: { section: "loan-card" } };
export const CustomerCard: Story = { args: { section: "customer-card" } };
export const MobileDashboard: Story = { args: { section: "mobile-dashboard" } };
export const Colors: Story = {
  render: () => <FoundationPreview section="colors" mode="light" />,
};
export const DarkColors: Story = {
  render: () => <FoundationPreview section="colors" mode="dark" />,
};
export const Typography: Story = {
  render: () => <FoundationPreview section="typography" mode="light" />,
};
export const Spacing: Story = {
  render: () => <FoundationPreview section="spacing" mode="light" />,
};
export const Iconography: Story = {
  render: () => <FoundationPreview section="iconography" mode="light" />,
};
