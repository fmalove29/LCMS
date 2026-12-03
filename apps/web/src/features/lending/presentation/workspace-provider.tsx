"use client";
import * as React from "react";
import Link from "../../../layout/route-link";
import { AppButton, AppStatePanel } from "@lendflow/react-ui";
import { usePathname } from "next/navigation";
import { PageLoading, pageSkeletonVariant } from "../../../layout/page-loading";
import { AppShell } from "../../../layout/app-shell";
import { createLendingRepository } from "../composition";
import type {
  LendingRepository,
  LendingWorkspace,
  LendingAction,
  ProductImageUpload,
} from "../domain/lending-repository";
import { DemoContext } from "../../../demo/provider";
type WorkspaceValue = {
  state: LendingWorkspace;
  busy: boolean;
  refresh: () => Promise<void>;
  uploadProductImage: (
    image: ProductImageUpload,
    uploadId: string,
  ) => Promise<string>;
  execute: (
    action: LendingAction,
    payload: Record<string, unknown>,
  ) => Promise<{ id: string }>;
};
const Workspace = React.createContext<WorkspaceValue | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = React.useState<LendingWorkspace | null>(null),
    [error, setError] = React.useState(""),
    [busy, setBusy] = React.useState(false),
    [loading, setLoading] = React.useState(true);
  const repo = React.useRef<LendingRepository | null>(null),
    locked = React.useRef(false),
    generation = React.useRef(0),
    pending = React.useRef<{ signature: string; id: string } | null>(null);
  const refresh = React.useCallback(async () => {
    const version = ++generation.current;
    if (!repo.current) return;
    try {
      const value = await repo.current.load();
      if (generation.current === version) {
        setState(value);
        setError("");
      }
    } catch {
      if (generation.current === version) {
        setState(null);
        setError(
          "Sign in to load your saved records. If you are already signed in, check your access and connection.",
        );
      }
    } finally {
      if (generation.current === version) setLoading(false);
    }
  }, []);
  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      repo.current = createLendingRepository();
      if (!repo.current) {
        setLoading(false);
        setError(
          "Supabase configuration is required. See the workspace README.",
        );
        return;
      }
      unsubscribe = repo.current.watchSession(() => {
        generation.current++;
        pending.current = null;
        setState(null);
        setLoading(true);
        queueMicrotask(() => void refresh());
      });
      void refresh();
    } catch {
      setLoading(false);
      setError("Check the Supabase project URL and publishable key.");
    }
    return () => {
      generation.current++;
      unsubscribe?.();
    };
  }, [refresh]);
  React.useEffect(() => {
    const onFocus = () => {
      if (!locked.current) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);
  async function execute(
    action: LendingAction,
    payload: Record<string, unknown>,
  ) {
    if (locked.current || !repo.current)
      throw new Error("An action is already in progress.");
    locked.current = true;
    setBusy(true);
    const { initialPassword: _password, ...publicPayload } = payload;
    const signature = JSON.stringify([action, publicPayload]);
    if (pending.current?.signature !== signature)
      pending.current = { signature, id: crypto.randomUUID() };
    try {
      const result = await repo.current.execute(
        action,
        payload,
        pending.current.id,
      );
      pending.current = null;
      await refresh();
      return result;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function uploadProductImage(
    image: ProductImageUpload,
    uploadId: string,
  ) {
    if (locked.current || !repo.current)
      throw new Error("An action is already in progress.");
    locked.current = true;
    setBusy(true);
    const version = generation.current;
    try {
      const path = await repo.current.uploadProductImage(image, uploadId);
      if (version !== generation.current)
        throw new Error(
          "Your account changed. Reopen the product before saving.",
        );
      return path;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  let content: React.ReactNode;
  if (loading)
    content = (
      <PageLoading
        embedded
        variant={pageSkeletonVariant(pathname)}
        label="Loading saved records"
      />
    );
  else if (!state)
    content = (
      <div>
        <AppStatePanel
          kind="error"
          title="Workspace unavailable"
          description={error}
          onRetry={() => void refresh()}
        />
        <AppButton asChild>
          <Link href="/account">Sign in</Link>
        </AppButton>
      </div>
    );
  else {
    const value = { state, busy, refresh, execute, uploadProductImage };
    content = (
      <Workspace.Provider value={value}>
        <DemoContext.Provider
          value={{
            state,
            busy,
            mutate: async () => {
              throw new Error(
                "This action is not available in the live workspace.",
              );
            },
            reset: () => void refresh(),
            viewState: "ready",
            setViewState: () => {},
            isLive: true,
          }}
        >
          <React.Suspense
            fallback={
              <PageLoading embedded variant={pageSkeletonVariant(pathname)} />
            }
          >
            {children}
          </React.Suspense>
        </DemoContext.Provider>
      </Workspace.Provider>
    );
  }
  return (
    <AppShell
      liveWorkspace={{
        isStaff: state?.isStaff ?? false,
        reviewCount: state?.loans.filter(
          (loan) => loan.approvalStatus === "ForReview",
        ).length,
        notifications: state?.notifications ?? [],
        busy: busy || loading,
        ready: Boolean(state) && !loading,
        refresh: () => void refresh(),
      }}
    >
      {content}
    </AppShell>
  );
}
export function useWorkspace() {
  const value = React.useContext(Workspace);
  if (!value) throw new Error("WorkspaceProvider is required.");
  return value;
}
