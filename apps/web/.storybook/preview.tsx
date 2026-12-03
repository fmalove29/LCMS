import type { Preview } from "@storybook/nextjs-vite";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@lendflow/react-ui";
import { DemoProvider } from "../src/demo/provider";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@lendflow/react-ui/styles.css";
import "../src/styles/app.css";
const preview: Preview = {
  parameters: { layout: "padded", nextjs: { appDirectory: true } },
  globalTypes: {
    theme: {
      description: "LendFlow theme",
      toolbar: {
        icon: "circlehollow",
        items: ["light", "dark", "system"],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light" },
  decorators: [
    (Story, context) => (
      <ThemeProvider
        attribute="class"
        forcedTheme={
          context.globals.theme === "system" ? undefined : context.globals.theme
        }
      >
        <TooltipProvider>
          <DemoProvider>
            <Story />
          </DemoProvider>
        </TooltipProvider>
      </ThemeProvider>
    ),
  ],
};
export default preview;
