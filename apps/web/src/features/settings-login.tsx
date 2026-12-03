"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  AppPageHeader,
  AppButton,
  AppCard,
  AppDataTable,
  AppInput,
  AppPasswordInput,
  AppSelect,
  AppSwitch,
  AppCheckbox,
  AppDialog,
  AppIcons,
} from "@lendflow/react-ui";
import { useDemo } from "../demo/provider";
import { DemoBanner, RouteButton, useDemoAction } from "./common";

export function SettingsPage({
  kind = "system",
}: {
  kind?: "system" | "users" | "roles";
}) {
  const { state } = useDemo(),
    { run, busy } = useDemoAction(),
    { theme, setTheme } = useTheme(),
    [mounted, setMounted] = React.useState(false),
    [notifications, setNotifications] = React.useState(true),
    [open, setOpen] = React.useState(false),
    [id, setId] = React.useState(""),
    [name, setName] = React.useState(""),
    [email, setEmail] = React.useState(""),
    [role, setRole] = React.useState("Loan Officer"),
    [status, setStatus] = React.useState("Active"),
    [selectedRole, setSelectedRole] = React.useState(state.roles[0].id);
  React.useEffect(() => setMounted(true), []);
  function edit(user?: (typeof state.users)[number]) {
    setId(user?.id ?? "");
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
    setRole(user?.role ?? "Loan Officer");
    setStatus(user?.status ?? "Active");
    setOpen(true);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const result = await run((draft) => {
      if (id)
        Object.assign(
          draft.users.find((u) => u.id === id)!,
          { name, email, role, status },
        );
      else
        draft.users.push({
          id: `USR-${String(draft.users.length + 1).padStart(3, "0")}`,
          name,
          email,
          role,
          status,
        });
      return true;
    }, "Demonstration user saved. No authentication account was created.");
    if (result) setOpen(false);
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Settings / Configuration preview"
        title={
          kind === "users"
            ? "User Management"
            : kind === "roles"
              ? "Roles and Permissions"
              : "System Settings"
        }
        description="Review interface preferences and fictional administrative controls."
        actions={
          kind === "users" ? (
            <AppButton leadingIcon="Plus" onClick={() => edit()}>
              Add demo user
            </AppButton>
          ) : undefined
        }
      />
      <DemoBanner>
        Administrative controls are demonstration state only. They do not grant
        real access or change authentication.
      </DemoBanner>
      {kind === "users" ? (
        <AppCard>
          <AppDataTable
            data={state.users}
            onView={edit}
            searchLabel="Search demo users"
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Demo email" },
              { key: "role", label: "Role" },
              { key: "status", label: "Status" },
            ]}
          />
        </AppCard>
      ) : kind === "roles" ? (
        <AppCard title="Permission preview">
          <AppSelect
            label="Demo role"
            value={selectedRole}
            onValueChange={(e) => setSelectedRole(e)}
            options={state.roles.map((r) => ({ value: r.id, label: r.name }))}
          />
          <div className="permission-list mt-6">
            {[
              "View customers",
              "Enroll customers",
              "Review applications",
              "Release loans",
              "Post payments",
              "Reverse payments",
              "View reports",
            ].map((permission) => (
              <label key={permission}>
                <span>{permission}</span>
                <AppCheckbox
                  disabled={busy}
                  checked={state.roles
                    .find((r) => r.id === selectedRole)!
                    .permissions.includes(permission)}
                  onCheckedChange={(value) =>
                    void run((draft) => {
                      const r = draft.roles.find((r) => r.id === selectedRole)!;
                      r.permissions = value
                        ? [...r.permissions, permission]
                        : r.permissions.filter((p) => p !== permission);
                      return true;
                    }, "Demonstration permission updated.")
                  }
                />
              </label>
            ))}
          </div>
        </AppCard>
      ) : (
        <div className="screens-two">
          <AppCard
            title="Appearance"
            description="Light, dark, and system themes use the shared semantic palette."
          >
            <div className="form-stack">
              <AppSelect
                label="Theme preference"
                value={mounted ? (theme ?? "system") : "system"}
                onValueChange={(e) => setTheme(e)}
                options={["light", "dark", "system"].map((value) => ({
                  value,
                  label: value[0].toUpperCase() + value.slice(1),
                }))}
              />
              <label className="control-label">
                <AppSwitch
                  checked={notifications}
                  onCheckedChange={setNotifications}
                />
                Preview notification preference
              </label>
            </div>
          </AppCard>
          <AppCard title="Regional defaults">
            <div className="form-grid">
              <AppInput label="Locale" value="en-PH" readOnly />
              <AppInput label="Currency" value="PHP" readOnly />
              <AppInput label="Timezone" value="Asia/Manila" readOnly />
              <AppInput
                label="Demonstration date"
                value={state.asOf}
                readOnly
              />
            </div>
          </AppCard>
        </div>
      )}
      <AppDialog
        open={open}
        onOpenChange={setOpen}
        title={id ? "Edit demo user" : "Add demo user"}
        description="Only a fictional UI record is saved. No sign-in credentials or external messages are generated."
      >
        <form className="form-stack" onSubmit={save}>
          <AppInput
            label="Fictional user name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <AppInput
            label="Demo email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@demo.example"
            required
          />
          <AppSelect
            label="Role"
            value={role}
            onValueChange={(e) => setRole(e)}
            options={state.roles.map((r) => ({ value: r.name, label: r.name }))}
          />
          <AppSelect
            label="Status"
            value={status}
            onValueChange={(e) => setStatus(e)}
            options={["Active", "Disabled"].map((value) => ({
              value,
              label: value,
            }))}
          />
          <div className="form-actions">
            <AppButton variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </AppButton>
            <AppButton type="submit" loading={busy}>
              Save demo user
            </AppButton>
          </div>
        </form>
      </AppDialog>
    </>
  );
}

export function LoginPage({
  passwordChange = false,
}: {
  passwordChange?: boolean;
}) {
  const router = useRouter(),
    [username, setUsername] = React.useState("demo.admin"),
    [password, setPassword] = React.useState("DemoOnly123!"),
    [confirmation, setConfirmation] = React.useState(""),
    [scenario, setScenario] = React.useState("Default"),
    [loading, setLoading] = React.useState(false),
    [error, setError] = React.useState(""),
    [help, setHelp] = React.useState(false);
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (passwordChange && (password.length < 8 || password !== confirmation)) {
      setError(
        "Use at least 8 characters and enter the same demo password twice.",
      );
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setLoading(false);
    if (
      !passwordChange &&
      (scenario === "Invalid credentials" ||
        username !== "demo.admin" ||
        password !== "DemoOnly123!")
    ) {
      setError("The demonstration username or password is incorrect.");
      return;
    }
    if (scenario === "Account disabled") {
      setError(
        "This demonstration account is disabled. Contact your administrator.",
      );
      return;
    }
    if (scenario === "Session expired") {
      setError(
        "Your demonstration session expired. Choose Default to try again.",
      );
      return;
    }
    toast.success(
      passwordChange
        ? "Demo password-change flow completed. No credentials were changed."
        : "Signed in to the demonstration workspace.",
    );
    router.push(
      !passwordChange && scenario === "First login"
        ? "/password-change"
        : "/dashboard",
    );
  }
  return (
    <div className="login-layout">
      <aside className="login-brand-panel">
        <div className="specimen-wrap">
          <span className="brand-symbol">
            <AppIcons.Landmark />
          </span>
          <strong className="text-xl">lendflow</strong>
        </div>
        <div>
          <h1>
            Clarity for every
            <br />
            financial journey.
          </h1>
          <p>
            A considered workspace for customers, loans, and collections. One
            consistent experience, from application to final payment.
          </p>
        </div>
        <small>Interactive prototype · Synthetic data only</small>
      </aside>
      <main className="login-form-panel">
        <form className="login-form" onSubmit={signIn}>
          <p className="eyebrow">LendFlow workspace</p>
          <h2>{passwordChange ? "Set your demo password" : "Welcome back"}</h2>
          <p>
            {passwordChange
              ? "Preview the first-login password change. No real credentials are modified."
              : "Sign in to explore the financial management prototype."}
          </p>
          {!passwordChange && (
            <AppInput
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
            />
          )}
          <AppPasswordInput
            label={passwordChange ? "New demo password" : "Password"}
            value={
              passwordChange && password === "DemoOnly123!" ? "" : password
            }
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={passwordChange ? "new-password" : "current-password"}
          />
          {passwordChange ? (
            <>
              <AppPasswordInput
                label="Confirm demo password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                required
                autoComplete="new-password"
              />
              <p className="small muted">
                At least 8 characters. Password managers and paste are
                supported.
              </p>
            </>
          ) : (
            <AppSelect
              label="Preview sign-in state"
              value={scenario}
              onValueChange={(e) => {
                setScenario(e);
                setError("");
              }}
              options={[
                "Default",
                "Invalid credentials",
                "Account disabled",
                "Session expired",
                "First login",
              ].map((value) => ({ value, label: value }))}
            />
          )}{" "}
          {error && (
            <p className="form-error-summary" role="alert">
              {error}
            </p>
          )}
          <AppButton type="submit" loading={loading} fullWidth>
            {passwordChange
              ? "Complete demo password change"
              : "Sign in to demo"}
          </AppButton>
          <AppButton variant="link" onClick={() => setHelp(true)}>
            Contact administrator
          </AppButton>
          <small>Demo only: demo.admin / DemoOnly123!</small>
          <Link
            className="text-center text-xs text-primary"
            href="/design-system"
          >
            Explore the design system
          </Link>
        </form>
      </main>
      <AppDialog
        open={help}
        onOpenChange={setHelp}
        title="Help & support preview"
        description="In production, customers contact their enrolling administrator. This prototype sends no support request."
        footer={<AppButton onClick={() => setHelp(false)}>Close</AppButton>}
      />
    </div>
  );
}
