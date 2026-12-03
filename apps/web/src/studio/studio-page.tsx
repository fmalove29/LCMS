"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  AppPageHeader,
  AppButton,
  AppIconButton,
  AppCard,
  AppSelect,
  AppSwitch,
  AppTabs,
  AppTabsList,
  AppTabsTrigger,
  AppTabsContent,
  AppCodeExample,
  AppIcons,
  AppStatusBadge,
  AppFinancialAmount,
  designTokens,
  type ButtonVariant,
  type ButtonSize,
} from "@lendflow/react-ui";
import examples from "../../../../packages/design-tokens/examples.json";
import { catalogItems, catalogGroups } from "./catalog";
import {
  PreviewContent,
  defaultPreview,
  type PreviewSettings,
} from "./preview-content";

export function StudioPage() {
  const query = useSearchParams(),
    section = query.get("section") ?? "overview",
    item = catalogItems.find((c) => c.slug === section) ?? catalogItems[0],
    { resolvedTheme, theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const previewTheme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const [settings, setSettings] =
      React.useState<PreviewSettings>(defaultPreview),
    [width, setWidth] = React.useState(1440),
    [tab, setTab] = React.useState("preview");
  const container = React.useRef<HTMLDivElement>(null),
    [available, setAvailable] = React.useState(720);
  React.useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver((entries) =>
      setAvailable(entries[0].contentRect.width),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [section, tab]);
  const scale = Math.min(1, available / width),
    params = new URLSearchParams({
      section,
      theme: previewTheme,
      variant: settings.variant,
      size: settings.size,
      ...Object.fromEntries(
        Object.entries(settings)
          .filter(([, v]) => typeof v === "boolean")
          .map(([k, v]) => [k, v ? "1" : "0"]),
      ),
    });
  const sectionExample = examples[section as keyof typeof examples];
  const reactCode =
    sectionExample?.react ??
    (section === "inputs"
      ? '<AppInput label="Customer name" required\n  description="Use fictional details in this prototype." />'
      : section === "badges"
        ? '<AppStatusBadge namespace="approval" code="Approved" />'
        : section === "financial-summary"
          ? '<AppFinancialSummary rows={[\n  { label: "Principal", value: 1250000 },\n  { label: "Total payable", value: 1287500, emphasis: true }\n]} />'
          : `<AppButton variant="${settings.variant}" size="${settings.size}"${settings.loading ? " loading" : ""}${settings.disabled ? " disabled" : ""}${settings.leading ? ' leadingIcon="Plus"' : ""}>\n  Create customer\n</AppButton>`);
  const flutterCode =
    sectionExample?.flutter ??
    (section === "inputs"
      ? "AppInput(\n  label: 'Customer name',\n  required: true,\n  helper: 'Use fictional details in this prototype.',\n)"
      : section === "badges"
        ? "AppStatusBadge(status: appStatus('approval', 'Approved'))"
        : section === "financial-summary"
          ? "AppFinancialSummary(rows: [\n  (label: 'Principal', value: 1250000),\n  (label: 'Total payable', value: 1287500),\n])"
          : `AppButton(\n  label: 'Create customer',\n  variant: AppButtonVariant.${settings.variant},\n  size: AppButtonSize.${settings.size === "icon" ? "medium" : settings.size},\n  loading: ${settings.loading},\n  onPressed: ${settings.disabled ? "null" : "() {}"},\n)`);
  const isFoundation = [
    "colors",
    "typography",
    "spacing",
    "border-radius",
    "elevation",
    "iconography",
    "motion",
    "breakpoints",
  ].includes(section);
  return (
    <div className="studio-page">
      <AppPageHeader
        eyebrow={`${item.group} / ${item.label}`}
        title={
          section === "overview" ? "One system. Every transaction." : item.label
        }
        description={
          section === "overview"
            ? "A shared visual language for clear, consistent financial experiences."
            : "Explore the component contract, interaction states, and platform equivalents."
        }
        actions={
          <>
            <span className="release-chip">UADS v0.2</span>
            <AppButton variant="outline" asChild>
              <Link href="/dashboard">
                Open workspace
                <AppIcons.ArrowUpRight />
              </Link>
            </AppButton>
          </>
        }
      />
      {section === "overview" && (
        <>
          <div className="studio-intro">
            <div>
              <span className="studio-mark">
                <AppIcons.Layers3 />
              </span>
              <p className="eyebrow">The LendFlow foundation</p>
              <h2>
                Designed to make
                <br />
                every detail count.
              </h2>
              <p>
                From a customer’s first application to their final payment, one
                considered system keeps every experience familiar.
              </p>
              <div className="studio-stats">
                <span>
                  <strong>{catalogItems.length}</strong> reference patterns
                </span>
                <span>
                  <strong>2</strong> native experiences
                </span>
                <span>
                  <strong>AA</strong> accessibility target
                </span>
              </div>
            </div>
            <div className="intro-specimen">
              <div className="intro-specimen-header">
                <span>Shared financial pattern</span>
                <AppStatusBadge namespace="loan" code="Active" />
              </div>
              <p>Outstanding balance</p>
              <AppFinancialAmount value={1030000} large />
              <div className="intro-progress">
                <span />
              </div>
              <div className="intro-specimen-meta">
                <span>50% of this demo loan repaid</span>
                <span>PHP</span>
              </div>
              <div className="specimen-wrap">
                <AppButton size="small" asChild>
                  <Link href="/design-system?section=payment-schedule">
                    <AppIcons.Receipt />
                    View schedule
                  </Link>
                </AppButton>
                <AppButton variant="ghost" size="small" asChild>
                  <Link href="/loans/application?id=LA-2026-000001">
                    <AppIcons.ArrowUpRight />
                    Details
                  </Link>
                </AppButton>
              </div>
            </div>
          </div>
          <div className="foundation-links">
            {[
              {
                name: "Colors",
                icon: "Palette",
                text: "Purposeful, accessible color.",
              },
              {
                name: "Typography",
                icon: "Type",
                text: "Clarity at every scale.",
              },
              {
                name: "Spacing",
                icon: "Ruler",
                text: "A consistent 4-point rhythm.",
              },
              {
                name: "Components",
                icon: "Component",
                text: "One contract, two platforms.",
              },
            ].map(({ name, icon, text }) => {
              const Icon = AppIcons[icon as keyof typeof AppIcons];
              return (
                <Link
                  key={name}
                  href={`/design-system?section=${name === "Components" ? "buttons" : name.toLowerCase()}`}
                >
                  <Icon />
                  <div>
                    <strong>{name}</strong>
                    <p>{text}</p>
                  </div>
                  <AppIcons.ArrowUpRight />
                </Link>
              );
            })}
          </div>
        </>
      )}
      {isFoundation ? (
        <FoundationPreview section={section} mode={previewTheme} />
      ) : (
        <div className="studio-workbench">
          <section className="playground-panel">
            <div className="playground-heading">
              <div>
                <span className="eyebrow">Interactive playground</span>
                <h2>
                  {section === "overview" ? "Try the system" : "Live preview"}
                </h2>
              </div>
              <div className="live-indicator">
                <span />
                Interactive
              </div>
            </div>
            <AppTabs value={tab} onValueChange={setTab}>
              <div className="preview-tabs">
                <AppTabsList>
                  <AppTabsTrigger value="preview">Preview</AppTabsTrigger>
                  <AppTabsTrigger value="code">Code</AppTabsTrigger>
                  <AppTabsTrigger value="accessibility">
                    Accessibility
                  </AppTabsTrigger>
                </AppTabsList>
                <div className="viewport-presets">
                  {[
                    [1440, "Desktop"],
                    [1280, "Laptop"],
                    [768, "Tablet"],
                    [390, "Mobile"],
                    [320, "Small mobile"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      aria-label={`${label} viewport ${value} pixels`}
                      aria-pressed={width === value}
                      title={`${label} · ${value}px`}
                      onClick={() => setWidth(Number(value))}
                    >
                      {value === 1440 ? (
                        <AppIcons.Monitor />
                      ) : value === 768 ? (
                        <AppIcons.Square />
                      ) : (
                        <AppIcons.Smartphone />
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <AppTabsContent value="preview">
                <div className="preview-frame-info">
                  <span>
                    {width}px viewport · {Math.round(scale * 100)}% scale
                  </span>
                  <span>
                    {previewTheme === "dark" ? "Dark" : "Light"} theme
                  </span>
                </div>
                <div
                  className="preview-frame"
                  ref={container}
                  style={{ height: Math.max(210, Math.round(490 * scale)) }}
                >
                  <iframe
                    title={`${item.label} interactive preview`}
                    src={`/component-preview?${params}`}
                    width={width}
                    height={490}
                    style={{
                      width,
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                    }}
                  />
                </div>
                <div className="preview-note">
                  <AppIcons.MousePointer2 />
                  All controls are interactive. Demonstration data only.
                </div>
              </AppTabsContent>
              <AppTabsContent value="code">
                <div className="code-examples">
                  <AppCodeExample
                    language="React TypeScript"
                    code={reactCode}
                  />
                  <AppCodeExample language="Flutter Dart" code={flutterCode} />
                </div>
              </AppTabsContent>
              <AppTabsContent value="accessibility">
                <div className="accessibility-notes">
                  <h3>Accessible by default</h3>
                  <ul>
                    <li>
                      Visible keyboard focus and native control semantics.
                    </li>
                    <li>
                      Accessible names, connected labels and error descriptions.
                    </li>
                    <li>
                      At least 48 logical pixels for Flutter actions; compact
                      web controls preserve target spacing.
                    </li>
                    <li>
                      Text labels accompany status color; currency values use
                      tabular numerals.
                    </li>
                    <li>
                      Respects reduced motion, system theme and text scaling.
                    </li>
                  </ul>
                  <p>
                    Automated checks support review. Keyboard and screen-reader
                    review remain part of acceptance.
                  </p>
                </div>
              </AppTabsContent>
            </AppTabs>
          </section>
          <aside className="inspector">
            <div className="inspector-heading">
              <AppIcons.SlidersHorizontal />
              <h2>Preview controls</h2>
              <AppIconButton
                label="Reset preview controls"
                icon="RefreshCw"
                onClick={() => {
                  setSettings(defaultPreview);
                  setWidth(1440);
                }}
              />
            </div>
            <section>
              <h3>Appearance</h3>
              <AppSelect
                label="Theme"
                value={mounted ? (theme ?? "system") : "system"}
                onValueChange={(e) => setTheme(e)}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                  { value: "system", label: "System" },
                ]}
              />
              <AppSelect
                label="Viewport"
                value={String(width)}
                onValueChange={(e) => setWidth(Number(e))}
                options={[
                  [1440, "Desktop · 1440"],
                  [1280, "Laptop · 1280"],
                  [768, "Tablet · 768"],
                  [390, "Mobile · 390"],
                  [320, "Small mobile · 320"],
                ].map(([value, label]) => ({
                  value: String(value),
                  label: String(label),
                }))}
              />
            </section>
            <section>
              <h3>Properties</h3>
              <AppSelect
                label="Variant"
                value={settings.variant}
                onValueChange={(e) =>
                  setSettings({
                    ...settings,
                    variant: e as ButtonVariant,
                  })
                }
                options={[
                  "primary",
                  "secondary",
                  "outline",
                  "ghost",
                  "destructive",
                  "link",
                ].map((value) => ({
                  value,
                  label: value[0].toUpperCase() + value.slice(1),
                }))}
              />
              <AppSelect
                label="Size"
                value={settings.size}
                onValueChange={(e) =>
                  setSettings({
                    ...settings,
                    size: e as ButtonSize,
                  })
                }
                options={["small", "medium", "large", "icon"].map((value) => ({
                  value,
                  label: value[0].toUpperCase() + value.slice(1),
                }))}
              />
            </section>
            <section>
              <h3>States & composition</h3>
              {(
                [
                  "disabled",
                  "loading",
                  "error",
                  "leading",
                  "trailing",
                  "fullWidth",
                ] as const
              ).map((key) => (
                <label key={key} className="inspector-toggle">
                  <span>
                    {
                      {
                        disabled: "Disabled",
                        loading: "Loading",
                        error: "Validation error",
                        leading: "Leading icon",
                        trailing: "Trailing icon",
                        fullWidth: "Full width",
                      }[key]
                    }
                  </span>
                  <AppSwitch
                    checked={settings[key]}
                    onCheckedChange={(value) =>
                      setSettings({ ...settings, [key]: value })
                    }
                  />
                </label>
              ))}
            </section>
          </aside>
        </div>
      )}
      <div className="component-contract">
        <div>
          <h2>Usage guidelines</h2>
          <p>
            Use semantic tokens and shared components. Keep financial rules and
            data access outside presentation. Adapt layouts to the available
            space.
          </p>
        </div>
        <div>
          <h2>Cross-platform contract</h2>
          <p>
            React uses shadcn primitives. Flutter uses native Material 3
            composition. Equivalent purpose and behavior, adapted to each
            platform.
          </p>
        </div>
        <div>
          <h2>Design review</h2>
          <p>
            Inspect default, loading, disabled and error states. Verify
            light/dark contrast and keyboard or touch interaction before
            approval.
          </p>
        </div>
      </div>
      {section === "overview" && (
        <div className="catalog-directory">
          <h2>Explore the library</h2>
          <div>
            {catalogGroups.slice(1).map((group) => (
              <AppCard
                key={group.name}
                title={group.name}
                description={`${group.items.length} reusable patterns`}
              >
                <div className="directory-links">
                  {group.items.slice(0, 5).map((label) => (
                    <Link
                      href={`/design-system?section=${label.toLowerCase().replaceAll(" ", "-")}`}
                      key={label}
                    >
                      {label}
                      <AppIcons.ChevronRight />
                    </Link>
                  ))}
                </div>
              </AppCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FoundationPreview({
  section,
  mode,
}: {
  section: string;
  mode: string;
}) {
  if (section === "colors")
    return (
      <AppCard
        title="Semantic color palette"
        description="Generated from the shared JSON source. Text and status pairs are contrast-tested."
      >
        <div className="swatch-grid">
          {Object.entries(designTokens)
            .filter(
              ([name, token]) =>
                name.startsWith(
                  `theme.${mode === "dark" ? "dark" : "light"}.`,
                ) && token.type === "color",
            )
            .map(([name, token]) => (
              <div key={name} className="swatch">
                <span style={{ background: String(token.value) }} />
                <strong>{name.split(".").at(-1)}</strong>
                <code>{String(token.value)}</code>
              </div>
            ))}
        </div>
      </AppCard>
    );
  if (section === "typography")
    return (
      <AppCard
        title="Inter type scale"
        description="Bundled on web and Flutter. Tabular numerals keep financial information aligned."
      >
        <div className="type-specimens">
          {[
            "display",
            "page",
            "section",
            "card",
            "body",
            "small",
            "caption",
            "label",
            "button",
            "financial",
          ].map((role) => {
            const size =
              designTokens[`type.${role}Size` as keyof typeof designTokens]
                ?.value;
            return (
              <div key={role}>
                <span>
                  {role} · {String(size)}px
                </span>
                <p
                  style={{
                    fontSize: Number(size),
                    fontWeight:
                      role === "display" ? 700 : role === "body" ? 400 : 600,
                  }}
                >
                  {role === "financial"
                    ? "₱125,500.00"
                    : "Every financial detail, clearly."}
                </p>
              </div>
            );
          })}
        </div>
      </AppCard>
    );
  if (section === "spacing")
    return (
      <AppCard
        title="The 4-point spacing system"
        description="A predictable rhythm for compact forms and readable summaries."
      >
        <div className="spacing-specimens">
          {Object.entries(designTokens)
            .filter(([name]) => name.startsWith("spacing."))
            .map(([name, token]) => (
              <div key={name}>
                <code>{name}</code>
                <span style={{ width: Number(token.value) }} />
                <small>{String(token.value)} px</small>
              </div>
            ))}
        </div>
      </AppCard>
    );
  if (section === "border-radius" || section === "elevation")
    return (
      <AppCard
        title={
          section === "border-radius"
            ? "Purposeful rounded corners"
            : "Quiet surface elevation"
        }
      >
        <div className="foundation-surfaces">
          {Object.entries(designTokens)
            .filter(([name]) =>
              name.startsWith(
                section === "border-radius" ? "radius." : "elevation.",
              ),
            )
            .map(([name, token]) => (
              <div
                key={name}
                style={
                  section === "border-radius"
                    ? { borderRadius: Number(token.value) }
                    : { boxShadow: String(token.value) }
                }
              >
                <span>{name.split(".").at(-1)}</span>
                <code>{String(token.value)}</code>
              </div>
            ))}
        </div>
      </AppCard>
    );
  if (section === "iconography")
    return (
      <AppCard
        title="Lucide icon language"
        description="One shared semantic registry; consistent stroke, sizing and accessible names."
      >
        <div className="icon-grid">
          {Object.entries(AppIcons).map(([name, Icon]) => (
            <div key={name}>
              <Icon aria-hidden />
              <span>{name}</span>
            </div>
          ))}
        </div>
      </AppCard>
    );
  if (section === "motion")
    return (
      <AppCard
        title="Motion with purpose"
        description="100ms feedback · 200ms transitions · 300ms larger reveals. Reduced motion is respected."
      >
        <div className="specimen-wrap">
          <AppButton loading>Saving demonstration</AppButton>
          <AppButton variant="outline">Hover or focus this action</AppButton>
        </div>
      </AppCard>
    );
  return (
    <AppCard
      title="Layout follows available space"
      description="Web: 640 / 768 / 1024 / 1280 / 1536. Flutter: compact <600, medium <840, expanded ≥840."
    >
      <div className="breakpoint-display">
        {[320, 390, 768, 1280, 1440].map((width) => (
          <div key={width}>
            <AppIcons.Monitor />
            <strong>{width}px</strong>
            <p>
              {width < 640 ? "Mobile" : width < 1024 ? "Tablet" : "Desktop"}
            </p>
          </div>
        ))}
      </div>
      <p className="muted">
        Use the viewport controls on component pages to inspect actual iframe
        widths.
      </p>
    </AppCard>
  );
}

export function ComponentPreviewRoute() {
  const query = useSearchParams(),
    section = query.get("section") ?? "buttons";
  React.useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      query.get("theme") === "dark",
    );
  }, [query]);
  const settings: PreviewSettings = {
    variant: (query.get("variant") ?? "primary") as ButtonVariant,
    size: (query.get("size") ?? "medium") as ButtonSize,
    disabled: query.get("disabled") === "1",
    loading: query.get("loading") === "1",
    error: query.get("error") === "1",
    leading: query.get("leading") === "1",
    trailing: query.get("trailing") === "1",
    fullWidth: query.get("fullWidth") === "1",
  };
  return (
    <main className="sample-page">
      <PreviewContent section={section} settings={settings} />
    </main>
  );
}
