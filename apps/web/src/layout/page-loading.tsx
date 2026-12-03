import {
  AppPageSkeleton,
  AppTopLoader,
  type PageSkeletonVariant,
} from "@lendflow/react-ui";

export function pageSkeletonVariant(path: string): PageSkeletonVariant {
  const pathname = path.split("?")[0].replace(/^\/+|\/+$/g, "");
  if (["", "account", "login", "password-change"].includes(pathname))
    return "account";
  if (
    /(enrollment|application|record|details|profile|approval|review|release)$/.test(
      pathname,
    )
  )
    return "form";
  return "workspace";
}

export function PageLoading({
  variant = "workspace",
  label = "Loading page",
  overlay = false,
  embedded = false,
}: {
  variant?: PageSkeletonVariant;
  label?: string;
  overlay?: boolean;
  embedded?: boolean;
}) {
  return (
    <div
      data-page-container={!overlay && !embedded ? true : undefined}
      className={`page-loading ${overlay ? "page-loading-overlay" : embedded ? "page-loading-embedded" : "sample-page"}`}
    >
      <div className="page-loading-content">
        <AppTopLoader label={label} />
        <AppPageSkeleton variant={variant} label={label} />
      </div>
    </div>
  );
}
