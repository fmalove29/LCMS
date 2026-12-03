"use client";
import * as React from "react";
import {
  AppPageHeader,
  AppCard,
  AppDataTable,
  AppButton,
  AppInput,
  AppSelect,
  AppDialog,
  AppStatePanel,
} from "@lendflow/react-ui";
import type { ProductOrder, LendingAction } from "../domain/lending-repository";
import { useLendingAction, ActionError, LiveLink, StaffOnly } from "./common";

export function InventoryPage() {
  const { state, save, busy, error } = useLendingAction();
  const [productId, setProduct] = React.useState("");
  const [kind, setKind] = React.useState("inventory.receive");
  const [quantity, setQuantity] = React.useState("1");
  const [remarks, setRemarks] = React.useState("");
  const [notice, setNotice] = React.useState("");
  if (!state.isStaff) return <StaffOnly />;
  if (!state.inventory)
    return (
      <AppStatePanel
        kind="error"
        title="Inventory setup required"
        description="Apply the inventory migration before managing stock."
      />
    );
  const balance = state.inventory.find((b) => b.productId === productId);
  const valid =
    /^-?\d{1,7}$/.test(quantity) &&
    Number(quantity) !== 0 &&
    (kind !== "inventory.receive" || Number(quantity) > 0);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    if (!balance || !valid) return;
    if (
      await save(kind as LendingAction, {
        productId,
        quantity: Number(quantity),
        version: balance.version,
        remarks,
      })
    ) {
      setNotice("Stock saved.");
      setRemarks("");
    }
  }
  return (
    <>
      <AppPageHeader
        title="Home Inventory"
        description="Counted physical stock, reservations and available units."
        actions={<LiveLink href="/orders">Manage orders</LiveLink>}
      />
      <AppCard title="Stock overview">
        <AppDataTable
          data={state.inventory.map((b) => ({
            ...b,
            id: b.productId,
            name:
              state.products.find((p) => p.id === b.productId)?.name ??
              b.productId,
          }))}
          searchLabel="Search stock"
          columns={[
            { key: "name", label: "Product" },
            { key: "onHand", label: "On hand", numeric: true },
            { key: "reserved", label: "Reserved", numeric: true },
            { key: "available", label: "Available", numeric: true },
            {
              key: "outstanding",
              label: "Awaiting stock",
              numeric: true,
              render: (b) => b.outstanding ?? 0,
            },
          ]}
        />
      </AppCard>
      <AppCard title="Record stock">
        <form className="form-stack" onSubmit={submit}>
          <ActionError message={error} />
          {notice && <p role="status">{notice}</p>}
          <AppSelect
            label="Product"
            value={productId}
            onValueChange={setProduct}
            options={state.products.map((p) => ({
              value: p.id,
              label: `${p.code} · ${p.name}`,
            }))}
          />
          <AppSelect
            label="Stock operation"
            value={kind}
            onValueChange={setKind}
            options={[
              {
                value: "inventory.receive",
                label: "Receive stock / opening count",
              },
              {
                value: "inventory.adjust",
                label: "Correct stock with an adjustment",
              },
            ]}
          />
          <AppInput
            label="Quantity change"
            type="number"
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            disabled={busy}
          />
          <p className="field-help">
            Use a positive count to receive stock. Adjustments accept positive
            or negative changes and cannot consume reserved units. Received
            stock is automatically reserved for confirmed waiting orders, oldest
            confirmation first.
          </p>
          <AppInput
            label="Receipt reference or adjustment reason"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            maxLength={1000}
            required
            disabled={busy}
          />
          <AppButton
            type="submit"
            loading={busy}
            disabled={!balance || !valid || !remarks.trim()}
          >
            Save stock change
          </AppButton>
        </form>
      </AppCard>
      <AppCard title="Recent stock activity">
        <AppDataTable
          data={state.inventoryEvents ?? []}
          searchLabel="Search stock activity"
          columns={[
            {
              key: "created_at",
              label: "Date",
              render: (e) =>
                new Date(e.created_at).toLocaleString("en-PH", {
                  timeZone: "Asia/Manila",
                }),
            },
            {
              key: "product_id",
              label: "Product",
              render: (e) =>
                state.products.find((p) => p.id === e.product_id)?.name ??
                e.product_id,
            },
            { key: "kind", label: "Activity" },
            { key: "quantity", label: "Units", numeric: true },
            { key: "previous_balance", label: "Before", numeric: true },
            { key: "ending_balance", label: "After", numeric: true },
            { key: "order_id", label: "Order" },
            { key: "remarks", label: "Reference / reason" },
          ]}
        />
      </AppCard>
    </>
  );
}

export function OrderStockAction({ order }: { order: ProductOrder }) {
  const { save, busy, error } = useLendingAction();
  const [action, setAction] = React.useState<LendingAction | null>(null);
  const [remarks, setRemarks] = React.useState("");
  if (
    order.version === undefined ||
    order.status === "Completed" ||
    order.status === "Cancelled"
  )
    return null;
  const label =
    action === "order.confirm"
      ? order.preorderConsent
        ? "Confirm pre-order"
        : "Confirm and reserve"
      : action === "order.release"
        ? "Release products"
        : "Cancel order";
  return (
    <>
      <div className="form-actions">
        {(order.status === "Pending" || order.status === "Confirmed") && (
          <AppButton
            size="small"
            disabled={busy}
            onClick={() => {
              setRemarks("");
              setAction(
                order.status === "Pending" ? "order.confirm" : "order.release",
              );
            }}
          >
            {order.status === "Pending"
              ? order.preorderConsent
                ? "Confirm pre-order"
                : "Confirm stock"
              : "Release"}
          </AppButton>
        )}
        <AppButton
          size="small"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setRemarks("");
            setAction("order.cancel");
          }}
        >
          Cancel order
        </AppButton>
      </div>
      <AppDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setAction(null);
        }}
        title={label}
        description={`${order.productName} · ${order.quantity} units · ${order.id}`}
      >
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              action &&
              (await save(action, {
                id: order.id,
                version: order.version,
                remarks,
              }))
            )
              setAction(null);
          }}
        >
          <ActionError message={error} />
          <p>
            {action === "order.confirm"
              ? order.preorderConsent
                ? "Reserve available units and confirm the remaining demand. New stock will be allocated automatically by confirmation time. Release becomes available when every unit is reserved."
                : "Reserves stock without reducing the physical count."
              : action === "order.release"
                ? "Confirm actual handover of all reserved units. This deducts physical stock and completes fulfillment. This action does not record payment or create a loan."
                : "Cancels the unreleased order and frees any reserved stock."}
          </p>
          <AppInput
            label="Reference or reason"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            required
            maxLength={1000}
            disabled={busy}
          />
          <div className="form-actions">
            <AppButton
              variant="outline"
              onClick={() => setAction(null)}
              disabled={busy}
            >
              Back
            </AppButton>
            <AppButton type="submit" loading={busy} disabled={!remarks.trim()}>
              {label}
            </AppButton>
          </div>
        </form>
      </AppDialog>
    </>
  );
}
