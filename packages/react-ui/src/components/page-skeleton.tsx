import { Skeleton } from "../primitives/skeleton";
import { cn } from "../utils";

export type PageSkeletonVariant = "account" | "form" | "workspace";

export function AppPageSkeleton({
  variant = "workspace",
  label = "Loading page",
}: {
  variant?: PageSkeletonVariant;
  label?: string;
}) {
  return (
    <section
      role="status"
      aria-label={label}
      aria-busy="true"
      className={cn("page-skeleton", `page-skeleton-${variant}`)}
      data-slot="page-skeleton"
      data-variant={variant}
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="page-skeleton-heading">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      {variant === "workspace" && (
        <div aria-hidden="true" className="page-skeleton-stats">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="page-skeleton-panel">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      )}
      <div aria-hidden="true" className="page-skeleton-panel">
        <Skeleton className="h-5 w-1/3" />
        {variant === "workspace" ? (
          <>
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: 5 }, (_, row) => (
              <div key={row} className="page-skeleton-row">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </>
        ) : (
          <>
            <div
              className={
                variant === "form"
                  ? "page-skeleton-fields"
                  : "page-skeleton-panel-body"
              }
            >
              {Array.from(
                { length: variant === "account" ? 2 : 6 },
                (_, index) => (
                  <div key={index} className="page-skeleton-field">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ),
              )}
            </div>
            <Skeleton className="h-10 w-32 max-w-full" />
          </>
        )}
      </div>
    </section>
  );
}
