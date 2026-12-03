"use client";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@lendflow/react-ui";
import { DemoProvider } from "./demo/provider";
import { AppShell } from "./layout/app-shell";
import { WorkspaceProvider } from "./features/lending/presentation/workspace-provider";
export function AppProviders({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isWorkspace =
    /^\/(dashboard|customers|loans|payments|collections|products|orders|inventory|reports|settings)(\/|$)/.test(
      path,
    );
  const routedContent =
    path === "/design-system" ? (
      <DemoProvider>
        <AppShell studio>{children}</AppShell>
      </DemoProvider>
    ) : path === "/component-preview" ? (
      <DemoProvider>{children}</DemoProvider>
    ) : isWorkspace ? (
      <WorkspaceProvider>{children}</WorkspaceProvider>
    ) : (
      children
    );
  const content = (
    <TooltipProvider>
      {routedContent}
      <Toaster position="bottom-right" richColors closeButton />
    </TooltipProvider>
  );
  // A preview owns its document theme from its URL; it must not initialize
  // a competing stored theme while the parent studio changes the iframe URL.
  if (path === "/component-preview") return content;
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {content}
    </ThemeProvider>
  );
}
