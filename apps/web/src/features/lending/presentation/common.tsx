"use client";
import * as React from "react";
import Link from "../../../layout/route-link";
import { useRouter } from "next/navigation";
import {
  AppButton,
  AppStatePanel,
  type AppButtonProps,
} from "@lendflow/react-ui";
import { useWorkspace } from "./workspace-provider";
import type { LendingAction } from "../domain/lending-repository";
export function LiveLink({
  href,
  children,
  ...props
}: AppButtonProps & { href: string }) {
  return (
    <AppButton asChild {...props}>
      <Link href={href}>{children}</Link>
    </AppButton>
  );
}
export function useLendingAction() {
  const workspace = useWorkspace(),
    [error, setError] = React.useState("");
  const router = useRouter();
  return {
    ...workspace,
    error,
    clearError: () => setError(""),
    save: async (
      action: LendingAction,
      payload: Record<string, unknown>,
      destination?: string,
    ) => {
      setError("");
      try {
        const result = await workspace.execute(action, payload);
        if (destination)
          router.push(`${destination}?id=${encodeURIComponent(result.id)}`);
        return result;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Unable to save this change.",
        );
        return null;
      }
    },
  };
}
export function ActionError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="form-error-summary">
      {message}
    </p>
  ) : null;
}
export function StaffOnly() {
  return (
    <AppStatePanel
      kind="permission"
      title="Staff access required"
      description="An owner must authorize your Supabase Auth user before you can manage lending records."
    />
  );
}
export function NotFound() {
  return (
    <AppStatePanel
      title="Record not found"
      description="The record does not exist or is not available to your account."
    />
  );
}
