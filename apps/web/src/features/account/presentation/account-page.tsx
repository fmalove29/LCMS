"use client";
import * as React from "react";
import Link from "../../../layout/route-link";
import {
  AppInput,
  AppPasswordInput,
  AppButton,
  AppIcons,
} from "@lendflow/react-ui";
import { useTheme } from "next-themes";
import { createAccountRepository } from "../composition";
import { PageLoading } from "../../../layout/page-loading";
import type {
  AccountRepository,
  AccountUser,
  ApplicationIdentity,
} from "../domain/account-repository";
export function AccountPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [attempt, setAttempt] = React.useState(0);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const [repository, setRepository] = React.useState<AccountRepository | null>(
      null,
    ),
    [ready, setReady] = React.useState(false),
    [identity, setIdentity] = React.useState<ApplicationIdentity | null>(null),
    [user, setUser] = React.useState<AccountUser | null>(null),
    [error, setError] = React.useState(""),
    [busy, setBusy] = React.useState(false),
    [email, setEmail] = React.useState(""),
    [password, setPassword] = React.useState("");
  React.useEffect(() => {
    setReady(false);
    setError("");
    let authRevision = 0;
    let active = true,
      unsubscribe: (() => void) | undefined;
    try {
      const repo = createAccountRepository();
      setRepository(repo);
      if (!repo) setReady(true);
      if (repo) {
        const initialRevision = authRevision;
        unsubscribe = repo.watchUser((value) => {
          authRevision++;
          if (active) setUser(value);
        });
        Promise.all([repo.identity(), repo.currentUser()])
          .then(([info, account]) => {
            if (active) {
              setIdentity(info);
              if (authRevision === initialRevision) setUser(account);
            }
          })
          .catch(() => {
            if (active)
              setError(
                "Unable to connect to your account. Check your connection and retry.",
              );
          })
          .finally(() => {
            if (active) setReady(true);
          });
      }
    } catch {
      setReady(true);
      setError(
        "Invalid Supabase configuration. Check the project URL and publishable key.",
      );
    }
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);
  React.useEffect(() => {
    if (error && ready) errorRef.current?.focus();
  }, [error, ready]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!repository || busy) return;
    setBusy(true);
    setError("");
    try {
      await repository.signIn(email, password);
      setPassword("");
    } catch {
      setError(
        "Sign-in failed. Check your credentials and connection, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    if (!repository || busy) return;
    setBusy(true);
    setError("");
    try {
      await repository.signOut();
      setUser(null);
    } catch {
      setError("Unable to sign out. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  if (!ready) return <PageLoading variant="account" label="Loading account" />;
  return (
    <div className="account-page" data-page-container>
      <header className="account-header">
        <Link
          href="/account"
          className="account-brand"
          aria-label="LendFlow account"
        >
          <span className="account-brand-mark">
            <AppIcons.Landmark aria-hidden />
          </span>
          <span>
            lend<span className="account-brand-accent">flow</span>
          </span>
        </Link>
        <div className="account-header-actions">
          <span className="account-private">
            <AppIcons.LockKeyhole aria-hidden />
            Private workspace
          </span>
          <AppButton
            variant="ghost"
            size="icon"
            aria-label="Change theme"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            leadingIcon={resolvedTheme === "dark" ? "Sun" : "Moon"}
          />
        </div>
      </header>
      <main id="main-content" className="account-layout">
        <section
          className="account-intro"
          aria-labelledby="account-intro-title"
        >
          <div>
            <p className="account-eyebrow">Sales · Inventory · Lending</p>
            <h2 id="account-intro-title">
              From the first order
              <br />
              to the last payment.
            </h2>
            <p className="account-intro-description">
              One place to follow your orders, keep stock in view, and stay on
              top of payments.
            </p>
          </div>
          <ul className="account-capabilities">
            <li>
              <span className="account-capability-icon">
                <AppIcons.ShoppingBag aria-hidden />
              </span>
              <div>
                <strong>Orders, without the guesswork</strong>
                <p>Browse products and follow your order’s progress.</p>
              </div>
            </li>
            <li>
              <span className="account-capability-icon">
                <AppIcons.Package aria-hidden />
              </span>
              <div>
                <strong>A clearer view of stock</strong>
                <p>Owners and staff can track inventory and fulfillment.</p>
              </div>
            </li>
            <li>
              <span className="account-capability-icon">
                <AppIcons.CalendarDays aria-hidden />
              </span>
              <div>
                <strong>Payments you can follow</strong>
                <p>Keep balances, schedules, and payment history together.</p>
              </div>
            </li>
          </ul>
          <p className="account-intro-footnote">
            <AppIcons.ShieldCheck aria-hidden />
            Your account. Your authorized workspace.
          </p>
        </section>
        <section className="account-form-panel" aria-labelledby="account-title">
          <div className="account-card">
            <span className="account-form-icon">
              <AppIcons.UserRound aria-hidden />
            </span>
            <div className="account-heading">
              <h1 id="account-title">
                {user
                  ? "You’re signed in"
                  : !repository
                    ? "Let’s get connected"
                    : "Welcome back"}
              </h1>
              <p>
                {user
                  ? "Your workspace is ready when you are."
                  : !repository
                    ? "Complete workspace setup to enable sign-in."
                    : "Sign in to your LendFlow account."}
              </p>
            </div>
            {error && (
              <div
                id="account-error"
                className="account-error"
                role="alert"
                tabIndex={-1}
                ref={errorRef}
              >
                <AppIcons.CircleAlert aria-hidden />
                <div>
                  <strong>
                    {user ? "Please try again" : "Unable to continue"}
                  </strong>
                  <p>{error}</p>
                  {!identity && (
                    <AppButton
                      variant="link"
                      disabled={busy}
                      onClick={() => setAttempt((v) => v + 1)}
                    >
                      Retry connection
                    </AppButton>
                  )}
                </div>
              </div>
            )}
            {!repository ? (
              <div className="account-setup">
                <div role="status" className="account-setup-message">
                  <h2>Connection setup required</h2>
                  <p>
                    The workspace connection has not been configured. Ask the
                    administrator to complete setup.
                  </p>
                </div>
                <details>
                  <summary>Administrator setup instructions</summary>
                  <p>
                    Set NEXT_PUBLIC_SUPABASE_URL and
                    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in apps/web/.env.local,
                    then restart the web app.
                  </p>
                </details>
              </div>
            ) : user ? (
              <>
                <div className="account-session">
                  <span className="account-session-icon">
                    <AppIcons.CircleCheck aria-hidden />
                  </span>
                  <div>
                    <span className="account-session-label">
                      Current account
                    </span>
                    <p>Signed in as {user.email}</p>
                  </div>
                </div>
                <div className="account-session-actions">
                  <AppButton asChild fullWidth>
                    <Link href="/dashboard">
                      Open lending workspace
                      <AppIcons.ArrowRight aria-hidden />
                    </Link>
                  </AppButton>
                  <AppButton
                    variant="outline"
                    fullWidth
                    loading={busy}
                    leadingIcon="LogOut"
                    onClick={signOut}
                  >
                    Sign out
                  </AppButton>
                </div>
                <p className="account-shared-device">
                  Using a shared device? Sign out when you’re finished.
                </p>
              </>
            ) : (
              <>
                <form
                  onSubmit={submit}
                  className="account-form"
                  aria-describedby={error ? "account-error" : undefined}
                >
                  <AppInput
                    label="Email address"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={busy}
                  />
                  <AppPasswordInput
                    label="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={busy}
                  />
                  <AppButton
                    type="submit"
                    fullWidth
                    loading={busy}
                    trailingIcon="ArrowRight"
                  >
                    {busy ? "Signing in…" : "Sign in"}
                  </AppButton>
                </form>
                <div className="account-help">
                  <AppIcons.CircleHelp aria-hidden />
                  <p>
                    Need an account or password help?
                    <br />
                    <strong>Contact the business owner.</strong>
                  </p>
                </div>
              </>
            )}
            <div className="account-card-footer">
              <AppIcons.LockKeyhole aria-hidden />
              <span>
                Access is limited to enrolled customers and authorized staff.
              </span>
            </div>
          </div>
          {identity && (
            <p className="account-version">
              {identity.name} · {identity.version}
            </p>
          )}
        </section>
      </main>
      <footer className="account-footer">
        <span>LendFlow · Built for everyday business</span>
        <Link href="/design-system">
          Design studio
          <AppIcons.ArrowUpRight aria-hidden />
        </Link>
      </footer>
    </div>
  );
}
