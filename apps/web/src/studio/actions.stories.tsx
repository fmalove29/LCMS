import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppButton, AppInput, AppStatusBadge } from "@lendflow/react-ui";
const meta = {
  title: "Components/AppButton",
  component: AppButton,
  tags: ["autodocs"],
  args: {
    children: "Create customer",
    variant: "primary",
    size: "medium",
    disabled: false,
    loading: false,
    leadingIcon: "Plus",
  },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "primary",
        "secondary",
        "outline",
        "ghost",
        "destructive",
        "link",
      ],
    },
    size: { control: "select", options: ["small", "medium", "large", "icon"] },
  },
} satisfies Meta<typeof AppButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Outline: Story = { args: { variant: "outline" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Destructive: Story = {
  args: {
    variant: "destructive",
    children: "Reverse demo payment",
    leadingIcon: "Undo2",
  },
};
export const Link: Story = { args: { variant: "link" } };
export const Loading: Story = {
  args: { loading: true, children: "Posting demonstration" },
};
export const Disabled: Story = { args: { disabled: true } };
export const FullWidth: Story = { args: { fullWidth: true } };
