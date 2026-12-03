"use client";
import { Suspense } from "react";
import { PageLoading } from "./layout/page-loading";
import { AccountPage } from "./features/account/presentation/account-page";
import { StudioPage, ComponentPreviewRoute } from "./studio/studio-page";
import { LiveWorkspaceRoute } from "./features/lending/presentation/workspace-page";
export function PrototypePage({ route }: { route: string }) {
  if (["", "account", "login", "password-change"].includes(route))
    return <AccountPage />;
  if (route === "component-preview")
    return (
      <Suspense fallback={<PageLoading />}>
        <ComponentPreviewRoute />
      </Suspense>
    );
  if (route === "design-system")
    return (
      <Suspense fallback={<PageLoading embedded />}>
        <StudioPage />
      </Suspense>
    );
  return <LiveWorkspaceRoute route={route} />;
}
