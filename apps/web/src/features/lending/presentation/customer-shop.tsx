"use client";
import * as React from "react";
import statusRegistry from "../../../../../../packages/design-tokens/tokens/status.json";
import {
  AppPageHeader,
  AppCard,
  AppDataTable,
  AppFinancialAmount,
  AppButton,
  AppInput,
  AppDialog,
  AppStatePanel,
  AppStatusBadge,
  AppCheckbox,
} from "@lendflow/react-ui";
import { OrderStockAction } from "./inventory-page";
import type { CatalogProduct } from "../domain/lending-repository";
import { useWorkspace } from "./workspace-provider";
import { ProductStorefront } from "./product-storefront";
import { ProductPhoto } from "./product-photo";
import { LiveLink, useLendingAction, ActionError } from "./common";

export function CustomerHome() {
  const { state } = useWorkspace();
  const customer = state.customers.find(
    (c) => c.id === state.currentCustomerId,
  );
  if (!customer) return <EnrollmentRequired />;
  return (
    <>
      <AppPageHeader
        title={`Welcome, ${customer.firstName}`}
        description="Your loans, products, and orders in one place."
      />
      <div className="screens-two">
        <AppCard
          title="My loans"
          description="View your applications, balances, and daily payment schedules."
        >
          <LiveLink href="/loans">View my loans</LiveLink>
        </AppCard>
        <AppCard
          title="Products"
          description="Browse available products and review your order before placing it."
        >
          <LiveLink href="/products">Browse products</LiveLink>
          <LiveLink href="/orders" variant="outline">
            My orders
          </LiveLink>
        </AppCard>
      </div>
    </>
  );
}
function EnrollmentRequired() {
  return (
    <AppStatePanel
      kind="permission"
      title="Enrolled customer account required"
      description="Ask staff to link your login to your enrolled customer account."
    />
  );
}
export function CustomerProducts() {
  const { state } = useWorkspace();
  const [selected, setSelected] = React.useState<CatalogProduct | null>(null);
  const customer = state.customers.find(
    (c) => c.id === state.currentCustomerId,
  );
  if (!customer) return <EnrollmentRequired />;
  if (customer.accountStatus !== "Active")
    return (
      <AppStatePanel
        kind="permission"
        title="Your account is inactive"
        description="Contact staff to restore product ordering access."
      />
    );
  const products = state.products.filter(
    (p) =>
      p.active &&
      state.brands.some((b) => b.id === p.brandId && b.active) &&
      state.categories.some((c) => c.id === p.categoryId && c.active),
  );
  return (
    <>
      <ProductStorefront products={products} onSelect={setSelected} />
      {selected && (
        <OrderConfirmation
          key={`${selected.id}-${selected.version}`}
          product={selected}
          close={() => setSelected(null)}
        />
      )}
    </>
  );
}

function OrderConfirmation({
  product,
  close,
}: {
  product: CatalogProduct;
  close: () => void;
}) {
  const { save, busy, error, state } = useLendingAction();
  const [quantity, setQuantity] = React.useState("1");
  const [preorderConsent, setPreorderConsent] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState<string | null>(null);
  const count = Number(quantity),
    valid = /^\d{1,2}$/.test(quantity) && count >= 1 && count <= 99;
  const current = state.products.find((p) => p.id === product.id);
  const changed = !current?.active || current.version !== product.version;
  const insufficient =
    current?.availableQuantity !== undefined &&
    count > current.availableQuantity;
  const blocked = insufficient && (!current?.allowPreorder || !preorderConsent);
  async function place() {
    if (!valid || busy || changed || blocked || confirmed) return;
    const result = await save("order.place", {
      productId: product.id,
      productVersion: product.version,
      quantity: count,
      ...(insufficient && preorderConsent ? { preorderConsent: true } : {}),
    });
    if (result) setConfirmed(result.id);
  }
  return (
    <AppDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      title={confirmed ? "Order placed" : "Review your order"}
      description={
        confirmed
          ? "Your order request has been saved."
          : "This submits a pending order request. Staff will arrange fulfillment with you."
      }
      footer={
        confirmed ? (
          <>
            <AppButton onClick={close}>Done</AppButton>
            <LiveLink href="/orders">View my orders</LiveLink>
          </>
        ) : (
          <>
            <AppButton
              className="customer-order-cancel"
              variant="outline"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </AppButton>
            <AppButton
              loading={busy}
              disabled={!valid || changed || blocked}
              onClick={place}
            >
              {insufficient && current?.allowPreorder
                ? "Place pre-order"
                : "Place order"}
            </AppButton>
          </>
        )
      }
    >
      {confirmed ? (
        <p role="status">Order reference: {confirmed}</p>
      ) : (
        <>
          {product.imagePath && (
            <ProductPhoto
              className="order-product-photo"
              url={product.imageUrl}
              name={product.name}
              hasImage
            />
          )}
          <p>
            <strong>{product.name}</strong> · {product.code}
          </p>
          <p>
            Unit price: <AppFinancialAmount value={product.price} />
          </p>
          <AppInput
            label="Quantity"
            type="number"
            min={1}
            max={99}
            step={1}
            value={quantity}
            disabled={busy}
            onChange={(e) => setQuantity(e.target.value)}
          />
          {current?.availableQuantity !== undefined && (
            <p>
              Available: {current.availableQuantity} units. Stock is reserved
              after staff confirmation.
            </p>
          )}
          {insufficient && current?.allowPreorder && (
            <label className="control-label">
              <AppCheckbox
                checked={preorderConsent}
                onCheckedChange={(v) => setPreorderConsent(v === true)}
                disabled={busy}
                aria-label="I agree to pre-order unavailable units"
              />
              I agree to pre-order{" "}
              {Math.max(0, count - (current.availableQuantity ?? 0))}{" "}
              unavailable units. Available units will be reserved after staff
              confirmation; the rest will wait for stock. Arrival date is not
              guaranteed.
            </label>
          )}
          {insufficient && !current?.allowPreorder && (
            <p role="alert">
              Choose a quantity within available stock. Pre-orders are not
              enabled for this product.
            </p>
          )}
          {!valid && <p role="alert">Enter a whole quantity from 1 to 99.</p>}
          <p>
            Total:{" "}
            <AppFinancialAmount value={valid ? product.price * count : 0} />
          </p>
          {changed && (
            <p role="alert">
              This product changed. Close this review and check the latest
              price.
            </p>
          )}
          <ActionError message={error} />
        </>
      )}
    </AppDialog>
  );
}
export function ProductOrders() {
  const { state } = useWorkspace();
  if (!state.isStaff && !state.currentCustomerId) return <EnrollmentRequired />;
  const orders = state.isStaff
    ? state.orders
    : state.orders.filter((o) => o.customerId === state.currentCustomerId);
  return (
    <>
      <AppPageHeader
        title={state.isStaff ? "Product orders" : "My orders"}
        description="Track stock confirmation and product release for your orders."
        actions={
          <LiveLink href="/products" variant="outline">
            Browse products
          </LiveLink>
        }
      />
      {orders.length === 0 ? (
        <AppStatePanel
          title="No orders yet"
          description="Your saved product orders will appear here."
        />
      ) : (
        <AppCard>
          <AppDataTable
            data={orders.map((o) => ({
              ...o,
              statusLabel: statusRegistry.order[o.status].label,
            }))}
            searchLabel="Search orders"
            filterKey="statusLabel"
            filterOptions={Object.values(statusRegistry.order).map(
              (s) => s.label,
            )}
            columns={[
              { key: "id", label: "Reference" },
              { key: "productName", label: "Product" },
              { key: "quantity", label: "Quantity", numeric: true },
              {
                key: "preorderConsent",
                label: "Order type",
                render: (o) => (o.preorderConsent ? "Pre-order" : "Regular"),
              },
              {
                key: "allocatedQuantity",
                label: "Reserved",
                numeric: true,
                render: (o) =>
                  o.allocatedQuantity ??
                  (o.status === "Confirmed" ? o.quantity : 0),
              },
              {
                key: "outstandingQuantity",
                label: "Awaiting stock",
                numeric: true,
                render: (o) => o.outstandingQuantity ?? 0,
              },
              {
                key: "total",
                label: "Total",
                numeric: true,
                render: (o) => <AppFinancialAmount value={o.total} />,
              },
              {
                key: "status",
                label: "Status",
                render: (o) => (
                  <AppStatusBadge namespace="order" code={o.status} />
                ),
              },
              ...(state.isStaff
                ? [
                    {
                      key: "stockActions",
                      label: "Stock actions",
                      sortable: false,
                      render: (o: (typeof orders)[number]) => (
                        <OrderStockAction order={o} />
                      ),
                    },
                  ]
                : []),
              {
                key: "createdAt",
                label: "Ordered",
                render: (o) =>
                  new Date(o.createdAt).toLocaleString("en-PH", {
                    timeZone: "Asia/Manila",
                  }),
              },
            ]}
          />
        </AppCard>
      )}
    </>
  );
}
