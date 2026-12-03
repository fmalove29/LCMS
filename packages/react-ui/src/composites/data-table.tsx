"use client";
import * as React from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  AppButton,
  AppIconButton,
  AppInput,
  AppSelect,
  AppDialog,
  AppStatePanel,
} from "../components/base";
import { Checkbox } from "../primitives/checkbox";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
} from "../primitives/dropdown-menu";
import { AppIcons } from "../icons";

export type AppColumn<T> = {
  key: string;
  label: string;
  numeric?: boolean;
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
};
export function AppDataTable<T extends { id: string }>({
  data,
  columns,
  searchLabel = "Search records",
  filterKey,
  filterOptions = [],
  state = "ready",
  onRetry,
  onCreate,
  createLabel = "Create record",
  onView,
}: {
  data: T[];
  columns: AppColumn<T>[];
  searchLabel?: string;
  filterKey?: string;
  filterOptions?: string[];
  state?: "ready" | "loading" | "empty" | "error";
  onRetry?: () => void;
  onCreate?: () => void;
  createLabel?: string;
  onView?: (row: T) => void;
}) {
  const [search, setSearch] = React.useState(""),
    [sorting, setSorting] = React.useState<SortingState>([]),
    [visibility, setVisibility] = React.useState<VisibilityState>({}),
    [selection, setSelection] = React.useState({}),
    [filter, setFilter] = React.useState("all"),
    [density, setDensity] = React.useState("normal"),
    [exporting, setExporting] = React.useState(false);
  const columnFilters = React.useMemo(
    () =>
      filterKey && filter !== "all" ? [{ id: filterKey, value: filter }] : [],
    [filterKey, filter],
  );
  const emptyData = React.useMemo<T[]>(() => [], []);
  const defs = React.useMemo<ColumnDef<T>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            aria-label="Select all rows on this page"
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(Boolean(v))}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Select ${row.original.id}`}
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      ...columns.map((col) => ({
        id: col.key,
        accessorFn: (row: T) =>
          (row as unknown as Record<string, unknown>)[col.key],
        header: col.label,
        filterFn: col.key === filterKey ? ("equalsString" as const) : undefined,
        enableSorting: col.sortable !== false,
        cell: ({ row }: { row: { original: T } }) =>
          col.render
            ? col.render(row.original)
            : String(
                (row.original as unknown as Record<string, unknown>)[col.key] ??
                  "—",
              ),
        meta: { numeric: col.numeric },
      })),
      ...(onView
        ? [
            {
              id: "actions",
              header: "Actions",
              enableSorting: false,
              enableHiding: false,
              cell: ({ row }: { row: { original: T } }) => (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <AppIconButton
                      icon="MoreHorizontal"
                      label={`Actions for ${row.original.id}`}
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => onView(row.original)}>
                      View record
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ),
            },
          ]
        : []),
    ],
    [columns, onView, filterKey],
  );
  const table = useReactTable({
    data: state === "empty" ? emptyData : data,
    columns: defs,
    getRowId: (r) => r.id,
    state: {
      globalFilter: search,
      sorting,
      columnVisibility: visibility,
      rowSelection: selection,
      columnFilters,
    },
    onGlobalFilterChange: setSearch,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setVisibility,
    onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });
  const visible = table.getFilteredRowModel().rows;
  const csv = [
    columns.map((c) => c.label).join(","),
    ...visible.map(({ original }) =>
      columns
        .map(
          (c) =>
            `"${String((original as unknown as Record<string, unknown>)[c.key] ?? "").replaceAll('"', '""')}"`,
        )
        .join(","),
    ),
  ].join("\n");
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "lendflow-records.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className={`data-table data-table-${density}`}>
      <div className="table-toolbar">
        <div className="table-tools">
          <div className="table-search">
            <AppInput
              label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                table.setPageIndex(0);
              }}
            />
          </div>
          {filterKey && (
            <AppSelect
              label="Filter status"
              value={filter}
              onValueChange={(e) => {
                setFilter(e);
                table.setPageIndex(0);
              }}
              options={[
                { value: "all", label: "All statuses" },
                ...filterOptions.map((v) => ({
                  value: v,
                  label: v.replace(/([a-z])([A-Z])/g, "$1 $2"),
                })),
              ]}
            />
          )}
        </div>
        <div className="table-actions">
          <AppSelect
            label="Density"
            value={density}
            onValueChange={(e) => setDensity(e)}
            options={[
              { value: "compact", label: "Compact" },
              { value: "normal", label: "Normal" },
              { value: "comfortable", label: "Comfortable" },
            ]}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <AppButton variant="outline" leadingIcon="SlidersHorizontal">
                Columns
              </AppButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table
                .getAllLeafColumns()
                .filter((c) => c.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(v) => column.toggleVisibility(v)}
                  >
                    {columns.find((c) => c.key === column.id)?.label ??
                      column.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <AppIconButton
            label="Refresh table"
            icon="RefreshCw"
            onClick={() => {
              setSelection({});
              onRetry?.();
            }}
          />
          <AppButton
            variant="outline"
            leadingIcon="Download"
            onClick={() => setExporting(true)}
          >
            Export
          </AppButton>
          {onCreate && (
            <AppButton leadingIcon="Plus" onClick={onCreate}>
              {createLabel}
            </AppButton>
          )}
        </div>
      </div>
      {Object.keys(selection).length > 0 && (
        <div className="selection-summary" role="status">
          {table.getFilteredSelectedRowModel().rows.length}{" "}
          {table.getFilteredSelectedRowModel().rows.length === 1
            ? "record"
            : "records"}{" "}
          selected{" "}
          <AppButton
            variant="link"
            size="small"
            onClick={() => setSelection({})}
          >
            Clear selection
          </AppButton>
        </div>
      )}
      {state === "loading" ? (
        <AppStatePanel
          kind="loading"
          title="Loading records"
          description="This is a simulated loading state."
        />
      ) : state === "error" ? (
        <AppStatePanel
          kind="error"
          title="Unable to load records"
          description="The request failed. Try loading the records again."
          onRetry={onRetry}
        />
      ) : visible.length === 0 ? (
        <AppStatePanel
          title="No matching records"
          description="Try another search or clear your filters."
          onRetry={() => {
            setSearch("");
            setFilter("all");
          }}
        />
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th
                        key={header.id}
                        aria-sort={
                          header.column.getIsSorted() === "asc"
                            ? "ascending"
                            : header.column.getIsSorted() === "desc"
                              ? "descending"
                              : undefined
                        }
                        className={
                          (
                            header.column.columnDef.meta as {
                              numeric?: boolean;
                            }
                          )?.numeric
                            ? "numeric"
                            : ""
                        }
                      >
                        {header.column.getCanSort() ? (
                          <button
                            className="sort-button"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            <span aria-hidden>
                              {header.column.getIsSorted() === "asc"
                                ? "↑"
                                : header.column.getIsSorted() === "desc"
                                  ? "↓"
                                  : "↕"}
                            </span>
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} data-selected={row.getIsSelected()}>
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={
                          (cell.column.columnDef.meta as { numeric?: boolean })
                            ?.numeric
                            ? "numeric"
                            : ""
                        }
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-records">
            {table.getRowModel().rows.map((row) => (
              <article key={row.id}>
                <div className="mobile-record-heading">
                  <strong>
                    {String(
                      (row.original as unknown as Record<string, unknown>)
                        .name ?? row.original.id,
                    )}
                  </strong>
                  {onView && (
                    <AppIconButton
                      label={`View ${row.original.id}`}
                      icon="ArrowUpRight"
                      onClick={() => onView(row.original)}
                    />
                  )}
                </div>
                <dl>
                  {columns.map((col) => (
                    <div key={col.key}>
                      <dt>{col.label}</dt>
                      <dd>
                        {col.render
                          ? col.render(row.original)
                          : String(
                              (
                                row.original as unknown as Record<
                                  string,
                                  unknown
                                >
                              )[col.key] ?? "—",
                            )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </>
      )}
      <div className="table-pagination">
        <p>
          {visible.length} records <span aria-hidden>·</span> Page{" "}
          {table.getState().pagination.pageIndex + 1} of{" "}
          {Math.max(1, table.getPageCount())}
        </p>
        <div className="table-actions">
          <AppSelect
            label="Rows per page"
            value={String(table.getState().pagination.pageSize)}
            onValueChange={(e) => table.setPageSize(Number(e))}
            options={[10, 25, 50, 100].map((v) => ({
              value: String(v),
              label: String(v),
            }))}
          />
          <AppIconButton
            label="Previous page"
            icon="ChevronLeft"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          />
          <AppIconButton
            label="Next page"
            icon="ChevronRight"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          />
        </div>
      </div>
      <AppDialog
        open={exporting}
        onOpenChange={setExporting}
        title="Demonstration export preview"
        description="Download the filtered records as CSV. Monetary columns use centavos."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setExporting(false)}>
              Close
            </AppButton>
            <AppButton leadingIcon="Download" onClick={download}>
              Download CSV
            </AppButton>
          </>
        }
      >
        <pre className="code-block">{csv}</pre>
      </AppDialog>
    </div>
  );
}
