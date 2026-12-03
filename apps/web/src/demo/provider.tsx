"use client";
import * as React from "react";
import { createDemoState, type DemoState } from "@lendflow/demo-data";
export type DemoViewState =
  "ready" | "loading" | "empty" | "error" | "offline" | "permission";
export type DemoContextValue = {
  isLive?: boolean;
  state: DemoState;
  busy: boolean;
  mutate: <T>(operation: (draft: DemoState) => T) => Promise<T>;
  reset: () => void;
  viewState: DemoViewState;
  setViewState: (state: DemoViewState) => void;
};
export const DemoContext = React.createContext<DemoContextValue | null>(null);
export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState(createDemoState),
    [busy, setBusy] = React.useState(false),
    [viewState, setViewState] = React.useState<DemoViewState>("ready"),
    snapshot = React.useRef(state),
    locked = React.useRef(false);
  const mutate = React.useCallback(
    async <T,>(operation: (draft: DemoState) => T): Promise<T> => {
      if (locked.current)
        throw Error("A demonstration action is already in progress.");
      locked.current = true;
      setBusy(true);
      try {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const draft = structuredClone(snapshot.current);
        const result = operation(draft);
        snapshot.current = draft;
        setState(draft);
        return result;
      } finally {
        locked.current = false;
        setBusy(false);
      }
    },
    [],
  );
  function reset() {
    if (locked.current) return;
    const value = createDemoState();
    snapshot.current = value;
    setState(value);
    setViewState("ready");
  }
  return (
    <DemoContext.Provider
      value={{ state, busy, mutate, reset, viewState, setViewState }}
    >
      {children}
    </DemoContext.Provider>
  );
}
export function useDemo() {
  const context = React.useContext(DemoContext);
  if (!context) throw Error("Wrap the prototype in DemoProvider.");
  return context;
}
