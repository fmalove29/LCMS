"use client";
import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../primitives/command";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { AppButton } from "../components/base";
import { AppIcons } from "../icons";

export function AppCombobox({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: { value: string; label: string; description?: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false),
    id = React.useId();
  return (
    <div className="app-field">
      <span id={id} className="field-label">
        {label}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <AppButton
            disabled={disabled}
            variant="outline"
            role="combobox"
            aria-labelledby={id}
            aria-expanded={open}
            trailingIcon="ChevronRight"
            className="combobox-trigger"
          >
            {options.find((o) => o.value === value)?.label ??
              "Choose an option"}
          </AppButton>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 w-[min(24rem,calc(100vw-2rem))]"
          align="start"
        >
          <Command>
            <CommandInput placeholder={`Search ${label.toLowerCase()}`} />
            <CommandList>
              <CommandEmpty>No matching options.</CommandEmpty>
              <CommandGroup>
                {options.map((o) => (
                  <CommandItem
                    key={o.value}
                    value={`${o.label} ${o.description ?? ""}`}
                    onSelect={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                  >
                    <div>
                      <strong>{o.label}</strong>
                      {o.description && (
                        <p className="text-muted-foreground text-xs">
                          {o.description}
                        </p>
                      )}
                    </div>
                    {value === o.value && (
                      <AppIcons.Check className="ml-auto" aria-hidden />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
export function AppFileUpload({
  label,
  accept,
  multiple = false,
}: {
  label: string;
  accept?: string;
  multiple?: boolean;
}) {
  const [files, setFiles] = React.useState<string[]>([]),
    id = React.useId();
  return (
    <div className="app-field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="upload-area">
        <AppIcons.Upload aria-hidden />
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) =>
            setFiles(Array.from(e.target.files ?? []).map((f) => f.name))
          }
        />
        <p>Preview only. Files stay on your device and are never uploaded.</p>
        {files.map((file) => (
          <span key={file}>{file}</span>
        ))}
      </div>
    </div>
  );
}
export function AppCodeExample({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="code-example">
      <div>
        <span>{language}</span>
        <AppButton
          variant="ghost"
          size="small"
          leadingIcon="Copy"
          onClick={copy}
        >
          {copied ? "Copied" : "Copy code"}
        </AppButton>
      </div>
      <pre className="code-block">
        <code>{code}</code>
      </pre>
      <span role="status" className="sr-only">
        {copied ? "Code copied to clipboard." : ""}
      </span>
    </div>
  );
}
