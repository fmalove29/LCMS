"use client";
import * as React from "react";
import { AppIcons } from "@lendflow/react-ui";

export function ProductPhoto({
  url,
  name,
  hasImage = false,
  className = "",
}: {
  url?: string | null;
  name: string;
  hasImage?: boolean;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const available = Boolean(url) && failedUrl !== url;
  return (
    <span className={`product-photo ${className}`}>
      {available ? (
        <img
          src={url!}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(url!)}
        />
      ) : (
        <>
          <AppIcons.Package aria-hidden />
          <span className="product-photo-caption">
            {hasImage || url ? "Image unavailable" : "No image available"}
          </span>
        </>
      )}
    </span>
  );
}
