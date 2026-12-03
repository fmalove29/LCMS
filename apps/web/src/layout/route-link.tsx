"use client";

import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import NextLink, { useLinkStatus } from "next/link";
import { PageLoading, pageSkeletonVariant } from "./page-loading";

function PendingNavigation({ path }: { path: string }) {
  const { pending } = useLinkStatus();
  return pending
    ? createPortal(
        <PageLoading overlay variant={pageSkeletonVariant(path)} />,
        document.getElementById("main-content") ??
          document.querySelector("[data-page-container]") ??
          document.body,
      )
    : null;
}

export default function RouteLink({
  children,
  ...props
}: ComponentProps<typeof NextLink>) {
  return (
    <NextLink {...props}>
      {children}
      <PendingNavigation
        path={
          typeof props.href === "string"
            ? props.href
            : (props.href.pathname ?? "/")
        }
      />
    </NextLink>
  );
}
