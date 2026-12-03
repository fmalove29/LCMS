"use client";
import * as React from "react";
import Link from "./route-link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  AppIcons,
  AppButton,
  AppIconButton,
  AppInput,
  AppDialog,
  AppSelect,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  AppSheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  AppFinancialAmount,
  type AppIconName,
} from "@lendflow/react-ui";
import { catalogGroups, slug } from "../studio/catalog";
import { DemoContext, type DemoViewState } from "../demo/provider";

export const workspaceNavigation: {
  group: string;
  items: [string, string, AppIconName][];
}[] = [
  {
    group: "Workspace",
    items: [["Dashboard", "/dashboard", "LayoutDashboard"]],
  },
  {
    group: "Customers",
    items: [
      ["Customer list", "/customers", "Users"],
      ["Customer enrollment", "/customers/enrollment", "UserRound"],
    ],
  },
  {
    group: "Loans",
    items: [
      ["Loan applications", "/loans", "Banknote"],
      ["For review", "/loans/review", "ClipboardCheck"],
      ["Approved applications", "/loans/approved", "CircleCheck"],
      ["Loan release", "/loans/release", "ArrowUpRight"],
      ["Active loans", "/loans/active", "Activity"],
      ["Completed loans", "/loans/completed", "CheckCheck"],
    ],
  },
  {
    group: "Payments",
    items: [
      ["Record payment", "/payments/record", "Wallet"],
      ["Payment history", "/payments", "Receipt"],
    ],
  },
  {
    group: "Collections",
    items: [
      ["Due today", "/collections", "CalendarDays"],
      ["Upcoming payments", "/collections/upcoming", "Clock"],
      ["Overdue accounts", "/collections/overdue", "ClockAlert"],
    ],
  },
  {
    group: "Products",
    items: [
      ["Product catalog", "/products", "Package"],
      ["Product orders", "/orders", "ShoppingBag"],
      ["Inventory", "/inventory", "Package"],
      ["Brands", "/products/brands", "ShoppingBag"],
      ["Categories", "/products/categories", "Layers3"],
    ],
  },
  {
    group: "Reports",
    items: [
      ["Collection report", "/reports", "FileText"],
      ["Loan register", "/reports/loans", "File"],
      ["Receivable aging", "/reports/aging", "History"],
      ["Statement of account", "/reports/statement", "Receipt"],
    ],
  },
  {
    group: "Settings",
    items: [
      ["User management", "/settings/users", "Users"],
      ["Roles and permissions", "/settings/roles", "ShieldCheck"],
      ["Interest & payment terms", "/settings/loan-plans", "Settings"],
    ],
  },
  {
    group: "Development",
    items: [
      ["Design system", "/design-system", "Layers3"],
      ["Supabase account", "/account", "ShieldCheck"],
    ],
  },
];

const customerNavigation: typeof workspaceNavigation = [
  {
    group: "My account",
    items: [
      ["Home", "/dashboard", "LayoutDashboard"],
      ["My loans", "/loans", "Banknote"],
      ["Products", "/products", "Package"],
      ["My orders", "/orders", "ShoppingBag"],
      ["Payment history", "/payments", "Receipt"],
      ["Account", "/account", "UserRound"],
    ],
  },
];
export type ShellWorkspace = {
  isStaff?: boolean;
  reviewCount?: number;
  notifications: readonly {
    id: string;
    title: string;
    description: string;
    date: string;
  }[];
  busy: boolean;
  ready: boolean;
  refresh: () => void;
};

function CatalogLinks({
  selected,
  collapsed,
  onNavigate,
}: {
  selected: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return catalogGroups.map((group) => (
    <div className="nav-group" key={group.name}>
      <p>{group.name}</p>
      {group.items.map((label) => {
        const key = slug(label);
        return (
          <Link
            key={key}
            className={selected === key ? "nav-item active" : "nav-item"}
            href={`/design-system?section=${key}`}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
          >
            <span className="nav-dot" />
            <span>{label}</span>
            {selected === key && <AppIcons.ChevronRight />}
          </Link>
        );
      })}
    </div>
  ));
}

function SelectedCatalogLinks(props: {
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const query = useSearchParams();
  return (
    <CatalogLinks {...props} selected={query.get("section") ?? "overview"} />
  );
}

export function AppShell({
  children,
  studio = false,
  liveWorkspace,
}: {
  children: React.ReactNode;
  studio?: boolean;
  liveWorkspace?: ShellWorkspace;
}) {
  const demo = React.useContext(DemoContext);
  const pathname = usePathname(),
    { theme, setTheme } = useTheme();
  const isLive = Boolean(liveWorkspace),
    busy = liveWorkspace?.busy ?? demo?.busy ?? false,
    reset = liveWorkspace?.refresh ?? demo?.reset ?? (() => {}),
    viewState = demo?.viewState ?? "ready",
    setViewState = demo?.setViewState ?? (() => {}),
    reviewCount = liveWorkspace
      ? liveWorkspace.reviewCount
      : demo?.state.loans.filter((loan) => loan.approvalStatus === "ForReview")
          .length,
    notificationItems = liveWorkspace
      ? liveWorkspace.notifications
      : (demo?.state.notifications ?? []);
  const [collapsed, setCollapsed] = React.useState(false),
    [mobileOpen, setMobileOpen] = React.useState(false),
    [searchOpen, setSearchOpen] = React.useState(false),
    [search, setSearch] = React.useState(""),
    [notifications, setNotifications] = React.useState(false),
    [resetOpen, setResetOpen] = React.useState(false);
  const navigation =
    isLive && !liveWorkspace?.isStaff
      ? customerNavigation
      : workspaceNavigation;
  const allLinks = navigation.flatMap((group) => group.items),
    title = studio
      ? "Design system"
      : (allLinks.find((item) => item[1] === pathname)?.[0] ??
        "Transaction details");
  React.useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  const nav = (
    <>
      <Link className="brand" href="/dashboard">
        <span className="brand-symbol">
          <AppIcons.Landmark />
        </span>
        <span className="brand-word">
          lend<span>flow</span>
          <small>{studio ? "DESIGN WORKSPACE" : "LOAN & CREDIT"}</small>
        </span>
      </Link>
      <div className="sidebar-context">
        <span className="context-avatar">LF</span>
        <span>
          <strong>
            {studio ? "Unified design system" : "LendFlow workspace"}
          </strong>
          <small>
            {studio
              ? "Components & patterns"
              : isLive
                ? "Supabase · Philippines"
                : "Demo branch · Philippines"}
          </small>
        </span>
        {!collapsed && (
          <span className="version-label">
            {studio ? "0.2" : isLive ? "LIVE" : "DEMO"}
          </span>
        )}
      </div>
      <nav aria-label={studio ? "Component catalog" : "Main navigation"}>
        {studio ? (
          <React.Suspense
            fallback={
              <CatalogLinks
                selected="overview"
                collapsed={collapsed}
                onNavigate={() => setMobileOpen(false)}
              />
            }
          >
            <SelectedCatalogLinks
              collapsed={collapsed}
              onNavigate={() => setMobileOpen(false)}
            />
          </React.Suspense>
        ) : (
          navigation.map((group) => (
            <div className="nav-group" key={group.group}>
              <p>{group.group}</p>
              {group.items.map(([label, url, name]) => {
                const Icon = AppIcons[name as AppIconName];
                return (
                  <Link
                    key={url}
                    className={
                      pathname === url ? "nav-item active" : "nav-item"
                    }
                    href={url}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? label : undefined}
                  >
                    <Icon aria-hidden />
                    <span>{label}</span>
                    {url === "/loans/review" && reviewCount !== undefined && (
                      <span className="nav-count">{reviewCount}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))
        )}
      </nav>
      <div className="sidebar-footer">
        {studio ? (
          <Link href="/dashboard" className="nav-item">
            <AppIcons.ArrowUpRight />
            <span>Open lending workspace</span>
          </Link>
        ) : (
          <Link href="/design-system" className="nav-item">
            <AppIcons.Component />
            <span>Explore design system</span>
          </Link>
        )}
        <div className="demo-note">
          <span className="demo-dot" />
          <span>
            {isLive ? "Saved Supabase records" : "Synthetic data only"}
          </span>
        </div>
      </div>
    </>
  );
  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="sidebar">{nav}</aside>
      <div className="mobile-nav-overlay" hidden={!mobileOpen}>
        <button
          className="mobile-nav-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
        <aside className="sidebar mobile-sidebar">
          <AppIconButton
            className="mobile-close"
            icon="X"
            label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          {nav}
        </aside>
      </div>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <AppIconButton
              label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              icon={collapsed ? "PanelLeftOpen" : "PanelLeftClose"}
              className="desktop-sidebar-toggle"
              onClick={() => setCollapsed(!collapsed)}
            />
            <AppIconButton
              label="Open navigation"
              icon="PanelLeftOpen"
              className="mobile-sidebar-toggle"
              onClick={() => setMobileOpen(true)}
            />
            <div className="breadcrumb">
              <span>{studio ? "UADS" : "Workspace"}</span>
              <AppIcons.ChevronRight />
              <strong>{title}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <button
              className="global-search"
              onClick={() => setSearchOpen(true)}
            >
              <AppIcons.Search />
              <span>Search workspace</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="environment-pill">
              {isLive ? "Live workspace" : "Design preview"}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <AppIconButton label="Change theme" icon="Sun" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {[
                  ["light", "Light"],
                  ["dark", "Dark"],
                  ["system", "System"],
                ].map(([value, label]) => (
                  <DropdownMenuItem
                    key={value}
                    onSelect={() => setTheme(value)}
                  >
                    {label}
                    {theme === value ? " ✓" : ""}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <AppIconButton
              label="Notifications"
              icon="Bell"
              disabled={isLive && !liveWorkspace?.ready}
              onClick={() => setNotifications(true)}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="user-avatar">
                  <span aria-hidden>{isLive ? "LF" : "AL"}</span>
                  <span className="sr-only">
                    {isLive ? "Open account menu" : "Open demo user menu"}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled>
                  {isLive
                    ? liveWorkspace?.ready
                      ? "Signed-in Supabase account"
                      : "Supabase account"
                    : "Alex · Demo administrator"}
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">Preferences</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={isLive ? "/account" : "/login"}>
                    {isLive ? "Account & sign out" : "Preview login"}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="main-content" className="page-content" data-page-container>
          {children}
        </main>
        <footer className="workspace-footer">
          <span>
            LendFlow <span aria-hidden>·</span>{" "}
            {studio
              ? "Unified Application Design System"
              : isLive
                ? "Live Supabase workspace"
                : "Demonstration workspace"}
          </span>
          <div>
            {!isLive && (
              <AppSelect
                label="Preview state"
                value={viewState}
                onValueChange={(e) => setViewState(e as DemoViewState)}
                options={[
                  "ready",
                  "loading",
                  "empty",
                  "error",
                  "offline",
                  "permission",
                ].map((value) => ({
                  value,
                  label: value[0].toUpperCase() + value.slice(1),
                }))}
              />
            )}
            <AppButton
              variant="ghost"
              size="small"
              leadingIcon="RefreshCw"
              disabled={busy}
              onClick={() => (isLive ? reset() : setResetOpen(true))}
            >
              {isLive ? "Refresh records" : "Reset demo data"}
            </AppButton>
          </div>
        </footer>
      </div>
      <AppDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Search the workspace"
        description="Jump to a screen in the demonstration workspace."
      >
        <AppInput
          label="Find a screen"
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Customers, payments, design system…"
        />
        <div className="search-results">
          {allLinks
            .filter(([label]) =>
              label.toLowerCase().includes(search.toLowerCase()),
            )
            .map(([label, url, name]) => {
              const Icon = AppIcons[name];
              return (
                <Link
                  key={url}
                  href={url}
                  onClick={() => {
                    setSearchOpen(false);
                    setSearch("");
                  }}
                >
                  <Icon />
                  <span>{label}</span>
                  <AppIcons.ArrowUpRight />
                </Link>
              );
            })}
        </div>
      </AppDialog>
      <AppDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset demonstration data?"
        description="Restore the original fictional records and discard changes made during this session."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setResetOpen(false)}>
              Keep changes
            </AppButton>
            <AppButton
              onClick={() => {
                reset();
                setResetOpen(false);
                toast.success("Demonstration data reset.");
              }}
            >
              Reset demo data
            </AppButton>
          </>
        }
      />
      <AppSheet open={notifications} onOpenChange={setNotifications}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Notifications</SheetTitle>
            <SheetDescription>
              Updates from your demonstration workspace.
            </SheetDescription>
          </SheetHeader>
          <div className="notification-list">
            {notificationItems.map((n) => (
              <article key={n.id}>
                <span className="notification-icon">
                  <AppIcons.Bell />
                </span>
                <div>
                  <strong>{n.title}</strong>
                  <p>{n.description}</p>
                  <small>{n.date} · Demo notification</small>
                </div>
              </article>
            ))}
          </div>
        </SheetContent>
      </AppSheet>
    </div>
  );
}
