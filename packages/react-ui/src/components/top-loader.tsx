"use client";

import { Progress } from "../primitives/progress";

export function AppTopLoader({ label = "Loading page" }: { label?: string }) {
  return <Progress aria-label={label} className="app-top-loader" />;
}
