"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { toast } from "sonner";
import {
  AppButton,
  AppIcons,
  AppStatePanel,
  AppPageSkeleton,
  type AppButtonProps,
  type AppIconName,
} from "@lendflow/react-ui";
import { useDemo } from "../demo/provider";
import type { DemoState } from "@lendflow/demo-data";
export function RouteButton({
  href,
  children,
  icon,
  ...props
}: Omit<AppButtonProps, "asChild" | "leadingIcon"> & {
  href: string;
  icon?: AppIconName;
}) {
  const Icon = icon ? AppIcons[icon] : null;
  return (
    <AppButton asChild {...props}>
      <Link href={href}>
        {Icon && <Icon aria-hidden />}
        {children}
      </Link>
    </AppButton>
  );
}
export function DemoBanner({ children }: { children?: React.ReactNode }) {
  return (
    <div className="demo-banner">
      <AppIcons.ShieldCheck aria-hidden />
      <p>
        {children ??
          "Demonstration workspace. All records are fictional; changes stay in this browser session. No funds move."}
      </p>
    </div>
  );
}
export function DemoBoundary({ children }: { children: React.ReactNode }) {
  const { viewState, setViewState } = useDemo();
  if (viewState === "ready") return children;
  if (viewState === "loading")
    return <AppPageSkeleton label="Loading demonstration data" />;
  if (viewState === "offline")
    return (
      <>
        <DemoBanner>
          Offline preview · Cached demonstration data as of 24 Nov 2026, 10:30
          AM. Balances are not live.
        </DemoBanner>
        {children}
      </>
    );
  return (
    <AppStatePanel
      kind={
        viewState === "error"
          ? "error"
          : viewState === "permission"
            ? "permission"
            : "empty"
      }
      title={
        {
          error: "Unable to load demonstration data",
          empty: "No records to display",
          permission: "You do not have access to this preview",
        }[viewState]
      }
      description="Use the preview-state control below or retry to restore the demonstration."
      onRetry={() => setViewState("ready")}
    />
  );
}
export function useDemoAction() {
  const { mutate, busy } = useDemo();
  return {
    busy,
    run: async <T,>(
      operation: (draft: DemoState) => T,
      message: string,
    ): Promise<T | undefined> => {
      try {
        const result = await mutate(operation);
        toast.success(message);
        return result;
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "The demonstration action could not be completed.",
        );
        return undefined;
      }
    },
  };
}
export function PersonCell({ name, id }: { name: string; id: string }) {
  return (
    <div className="person-cell">
      <span className="person-avatar">
        {name
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")}
      </span>
      <div>
        <Link className="record-link" href={`/customers/profile?id=${id}`}>
          {name}
        </Link>
        <small>{id}</small>
      </div>
    </div>
  );
}
export function downloadDemoText(filename: string, content: string) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
