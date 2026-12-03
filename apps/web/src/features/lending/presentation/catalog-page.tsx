"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppCard,
  AppDataTable,
  AppInput,
  AppTextArea,
  AppCurrencyInput,
  AppSelect,
  AppButton,
  AppDialog,
  AppSwitch,
  AppStatusBadge,
  AppFinancialAmount,
} from "@lendflow/react-ui";
import type {
  CatalogProduct,
  CatalogReference,
} from "../domain/lending-repository";
import { ProductPhoto } from "./product-photo";
import {
  productImageMaxBytes,
  productImageTypes,
} from "../domain/lending-repository";
import { useWorkspace } from "./workspace-provider";
import { useLendingAction, LiveLink, ActionError, StaffOnly } from "./common";

type ReferenceKind = "brand" | "category";
const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
const matchesStatus = (active: boolean, status: string) =>
  status === "all" || active === (status === "active");
function CatalogStatus({ active }: { active: boolean }) {
  return (
    <AppStatusBadge namespace="catalog" code={active ? "Active" : "Inactive"} />
  );
}

export function LiveCatalogPage({ route }: { route: string }) {
  const { state } = useWorkspace();
  if (!state.isStaff) return <StaffOnly />;
  const kind =
    route === "products/brands"
      ? "brand"
      : route === "products/categories"
        ? "category"
        : "product";
  return (
    <>
      <nav className="specimen-wrap" aria-label="Product maintenance pages">
        <LiveLink
          href="/products"
          variant={kind === "product" ? "primary" : "outline"}
        >
          Product Catalog
        </LiveLink>
        <LiveLink
          href="/products/brands"
          variant={kind === "brand" ? "primary" : "outline"}
        >
          Brands
        </LiveLink>
        <LiveLink
          href="/products/categories"
          variant={kind === "category" ? "primary" : "outline"}
        >
          Categories
        </LiveLink>
      </nav>
      {kind === "product" ? (
        <ProductCatalog />
      ) : (
        <ReferenceMaintenance kind={kind} />
      )}
    </>
  );
}

function ReferenceMaintenance({ kind }: { kind: ReferenceKind }) {
  const { state, busy } = useWorkspace();
  const [status, setStatus] = React.useState("all");
  const [editing, setEditing] = React.useState<
    CatalogReference | null | undefined
  >(undefined);
  const rows = kind === "brand" ? state.brands : state.categories;
  const title = kind === "brand" ? "Brands" : "Categories";
  const count = (id: string) =>
    state.products.filter(
      (product) =>
        (kind === "brand" ? product.brandId : product.categoryId) === id,
    ).length;
  return (
    <>
      <AppPageHeader
        title={title}
        description={`Maintain ${title.toLowerCase()} used by the product catalog.`}
        actions={
          <AppButton
            leadingIcon="Plus"
            onClick={() => setEditing(null)}
            disabled={busy}
          >
            Add {kind}
          </AppButton>
        }
      />
      <AppCard>
        <AppSelect
          label="Filter status"
          value={status}
          onValueChange={setStatus}
          options={statusOptions}
        />
        <AppDataTable
          data={rows.filter((row) => matchesStatus(row.active, status))}
          searchLabel={`Search ${title.toLowerCase()}`}
          columns={[
            { key: "name", label: "Name" },
            { key: "description", label: "Description" },
            {
              key: "productCount",
              label: "Products",
              numeric: true,
              sortable: false,
              render: (row) => (
                <LiveLink
                  href={`/products?${kind}=${encodeURIComponent(row.id)}`}
                  variant="link"
                >
                  {count(row.id)} products
                </LiveLink>
              ),
            },
            {
              key: "active",
              label: "Status",
              render: (row) => <CatalogStatus active={row.active} />,
            },
            {
              key: "actions",
              label: "Actions",
              sortable: false,
              render: (row) => (
                <AppButton
                  size="small"
                  variant="outline"
                  disabled={busy}
                  aria-label={`Edit ${kind} ${row.name}`}
                  onClick={() => setEditing(row)}
                >
                  Edit
                </AppButton>
              ),
            },
          ]}
        />
      </AppCard>
      <AppDialog
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(undefined);
        }}
        title={editing ? `Edit ${kind}` : `Add ${kind}`}
        description={`Maintain the ${kind} name, description and active status.`}
      >
        {editing !== undefined && (
          <ReferenceEditor
            key={editing?.id ?? "new"}
            kind={kind}
            record={editing}
            close={() => setEditing(undefined)}
          />
        )}
      </AppDialog>
    </>
  );
}

function ReferenceEditor({
  kind,
  record,
  close,
}: {
  kind: ReferenceKind;
  record: CatalogReference | null;
  close: () => void;
}) {
  const { save, busy, error } = useLendingAction();
  const [name, setName] = React.useState(record?.name ?? "");
  const [description, setDescription] = React.useState(
    record?.description ?? "",
  );
  const [active, setActive] = React.useState(record?.active ?? true);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (
      await save(`${kind}.save`, {
        id: record?.id,
        version: record?.version,
        name,
        description,
        active,
      })
    )
      close();
  }
  return (
    <form onSubmit={submit} className="form-stack">
      <ActionError message={error} />
      <AppInput
        label={kind === "brand" ? "Brand name" : "Category name"}
        required
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={busy}
      />
      <AppTextArea
        label="Description"
        maxLength={2000}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={busy}
      />
      <label className="control-label">
        <AppSwitch
          checked={active}
          onCheckedChange={setActive}
          disabled={busy}
          aria-label={`${kind === "brand" ? "Brand" : "Category"} active`}
        />
        Active
      </label>
      <p className="field-help">
        Deactivate or reassign active products before making this {kind}{" "}
        inactive.
      </p>
      <div className="form-actions">
        <AppButton variant="outline" disabled={busy} onClick={close}>
          Cancel
        </AppButton>
        <AppButton type="submit" loading={busy}>
          Save {kind}
        </AppButton>
      </div>
    </form>
  );
}

function ProductCatalog() {
  const { state, busy } = useWorkspace();
  const query = useSearchParams();
  const brandParam = query.get("brand") ?? "all",
    categoryParam = query.get("category") ?? "all";
  const [brand, setBrand] = React.useState(brandParam),
    [category, setCategory] = React.useState(categoryParam),
    [status, setStatus] = React.useState("all");
  const [editing, setEditing] = React.useState<
    CatalogProduct | null | undefined
  >(undefined);
  React.useEffect(() => {
    setBrand(brandParam);
    setCategory(categoryParam);
  }, [brandParam, categoryParam]);
  const canCreate =
    state.brands.some((row) => row.active) &&
    state.categories.some((row) => row.active);
  const products = state.products.filter(
    (product) =>
      (brand === "all" || product.brandId === brand) &&
      (category === "all" || product.categoryId === category) &&
      matchesStatus(product.active, status),
  );
  return (
    <>
      <AppPageHeader
        title="Product Catalog"
        description="Maintain product codes, brand/category assignments and selling prices."
        actions={
          <AppButton
            leadingIcon="Plus"
            disabled={busy || !canCreate}
            onClick={() => setEditing(null)}
          >
            Add product
          </AppButton>
        }
      />
      {!canCreate && (
        <AppCard title="Set up brands and categories">
          <p>
            Add at least one active brand and category before creating products.
          </p>
          <div className="specimen-wrap">
            <LiveLink href="/products/brands" variant="outline">
              Maintain brands
            </LiveLink>
            <LiveLink href="/products/categories" variant="outline">
              Maintain categories
            </LiveLink>
          </div>
        </AppCard>
      )}
      <AppCard>
        <div className="form-grid">
          <AppSelect
            label="Filter brand"
            value={brand}
            onValueChange={setBrand}
            options={[
              { value: "all", label: "All brands" },
              ...state.brands.map((row) => ({
                value: row.id,
                label: row.name,
              })),
            ]}
          />
          <AppSelect
            label="Filter category"
            value={category}
            onValueChange={setCategory}
            options={[
              { value: "all", label: "All categories" },
              ...state.categories.map((row) => ({
                value: row.id,
                label: row.name,
              })),
            ]}
          />
          <AppSelect
            label="Filter status"
            value={status}
            onValueChange={setStatus}
            options={statusOptions}
          />
        </div>
        <AppDataTable
          data={products}
          searchLabel="Search products"
          columns={[
            {
              key: "image",
              label: "Image",
              sortable: false,
              render: (product) => (
                <ProductPhoto
                  className="catalog-product-photo"
                  url={product.imageUrl}
                  name={product.name}
                  hasImage={Boolean(product.imagePath)}
                />
              ),
            },
            { key: "code", label: "Product code" },
            { key: "name", label: "Product" },
            { key: "brand", label: "Brand" },
            { key: "category", label: "Category" },
            {
              key: "price",
              label: "Selling price",
              numeric: true,
              render: (product) => <AppFinancialAmount value={product.price} />,
            },
            {
              key: "active",
              label: "Status",
              render: (product) => <CatalogStatus active={product.active} />,
            },
            {
              key: "actions",
              label: "Actions",
              sortable: false,
              render: (product) => (
                <AppButton
                  variant="outline"
                  size="small"
                  disabled={busy}
                  aria-label={`Edit product ${product.name}`}
                  onClick={() => setEditing(product)}
                >
                  Edit
                </AppButton>
              ),
            },
          ]}
        />
      </AppCard>
      <AppDialog
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(undefined);
        }}
        title={editing ? "Edit product" : "Add product"}
        description="Maintain the product's code, classification, selling price and active status."
      >
        {editing !== undefined && (
          <ProductEditor
            key={editing?.id ?? "new"}
            product={editing}
            close={() => setEditing(undefined)}
          />
        )}
      </AppDialog>
    </>
  );
}

function ProductEditor({
  product,
  close,
}: {
  product: CatalogProduct | null;
  close: () => void;
}) {
  const { state, save, busy, error, uploadProductImage } = useLendingAction();
  const [code, setCode] = React.useState(product?.code ?? ""),
    [name, setName] = React.useState(product?.name ?? ""),
    [brand, setBrand] = React.useState(product?.brandId ?? ""),
    [category, setCategory] = React.useState(product?.categoryId ?? ""),
    [description, setDescription] = React.useState(product?.description ?? ""),
    [active, setActive] = React.useState(product?.active ?? true);
  const preordersReady =
    state.preordersEnabled ??
    state.products.some((p) => p.allowPreorder !== undefined);
  const [allowPreorder, setAllowPreorder] = React.useState(
    product?.allowPreorder ?? false,
  );
  const [price, setPrice] = React.useState<number | null>(
    product?.price ?? null,
  );
  const imageInput = React.useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePath, setImagePath] = React.useState<string | null>(
    product?.imagePath ?? null,
  );
  const [preview, setPreview] = React.useState<string | null>(
    product?.imageUrl ?? null,
  );
  const [imageError, setImageError] = React.useState("");
  const [invalidFile, setInvalidFile] = React.useState(false);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [saving, setSaving] = React.useState(false);
  const upload = React.useRef<{ id: string; path?: string } | null>(null);
  React.useEffect(() => {
    if (!imageFile) {
      setPreview(imagePath ? (product?.imageUrl ?? null) : null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, imagePath, product?.imageUrl]);
  function selectImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !productImageTypes.includes(
        file.type as (typeof productImageTypes)[number],
      ) ||
      !file.size ||
      file.size > productImageMaxBytes
    ) {
      setInvalidFile(true);
      setImageError("Choose a JPG, PNG or WebP image up to 5 MB.");
      event.target.value = "";
      return;
    }
    setImageError("");
    setInvalidFile(false);
    setImageFile(file);
    upload.current = { id: crypto.randomUUID() };
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (price === null || saving || busy || invalidFile) return;
    setSaving(true);
    setImageError("");
    try {
      let path = imagePath;
      if (imageFile && upload.current) {
        if (!upload.current.path) {
          const bytes = await imageFile.arrayBuffer();
          if (!mounted.current) return;
          upload.current.path = await uploadProductImage(
            {
              bytes,
              contentType: imageFile.type,
            },
            upload.current.id,
          );
        }
        path = upload.current.path;
      }
      if (!mounted.current) return;
      if (
        await save("product.save", {
          id: product?.id,
          version: product?.version,
          code,
          name,
          brandId: brand,
          categoryId: category,
          description,
          price,
          active,
          imagePath: path,
          ...(preordersReady ? { allowPreorder } : {}),
        })
      )
        close();
    } catch (failure) {
      setImageError(
        failure instanceof Error
          ? failure.message
          : "Unable to upload the image. Please retry.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="form-stack">
      <ActionError message={error} />
      <div className="form-grid">
        <AppInput
          label="Product code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
          maxLength={50}
          pattern={"[A-Za-z0-9][A-Za-z0-9._\\-]{0,49}"}
          description="Letters, numbers, dots, hyphens and underscores. Saved in uppercase."
          disabled={busy || saving}
        />
        <AppInput
          label="Product name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={100}
          disabled={busy || saving}
        />
        <AppSelect
          label="Brand"
          value={brand}
          onValueChange={setBrand}
          placeholder="Choose a brand"
          required
          disabled={busy || saving}
          options={state.brands
            .filter((row) => row.active || row.id === product?.brandId)
            .map((row) => ({
              value: row.id,
              label: row.active ? row.name : `${row.name} (inactive)`,
            }))}
        />
        <AppSelect
          label="Category"
          value={category}
          onValueChange={setCategory}
          placeholder="Choose a category"
          required
          disabled={busy || saving}
          options={state.categories
            .filter((row) => row.active || row.id === product?.categoryId)
            .map((row) => ({
              value: row.id,
              label: row.active ? row.name : `${row.name} (inactive)`,
            }))}
        />
        <AppCurrencyInput
          label="Selling price (PHP)"
          valueMinor={price}
          onValueChange={setPrice}
          minMinor={1}
          maxMinor={1000000000000}
          required
          disabled={busy || saving}
        />
        <label className="control-label">
          <AppSwitch
            checked={active}
            onCheckedChange={setActive}
            disabled={busy || saving}
            aria-label="Product active"
          />
          Active
        </label>
      </div>
      {preordersReady && (
        <label className="control-label">
          <AppSwitch
            checked={allowPreorder}
            onCheckedChange={setAllowPreorder}
            disabled={busy || saving}
            aria-label="Allow pre-orders"
          />
          Allow pre-orders when stock is unavailable
        </label>
      )}
      <section className="product-image-editor" aria-label="Product image">
        <div className="product-image-preview">
          <ProductPhoto
            url={preview}
            name={name || "Product image preview"}
            hasImage={Boolean(imagePath || imageFile)}
          />
        </div>
        <div className="product-image-controls">
          <AppInput
            label="Product image"
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={selectImage}
            disabled={busy || saving}
            description="JPG, PNG or WebP, up to 5 MB. The image is uploaded when you save the product."
          />
          {(imageFile || imagePath) && (
            <AppButton
              variant="outline"
              size="small"
              disabled={busy || saving}
              onClick={() => {
                if (imageInput.current) imageInput.current.value = "";
                setImageFile(null);
                setImagePath(null);
                setImageError("");
                setInvalidFile(false);
                upload.current = null;
              }}
            >
              Remove image
            </AppButton>
          )}
          <ActionError message={imageError} />
        </div>
      </section>
      <AppTextArea
        label="Description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={2000}
        disabled={busy || saving}
      />
      <div className="form-actions">
        <AppButton variant="outline" disabled={busy || saving} onClick={close}>
          Cancel
        </AppButton>
        <AppButton
          type="submit"
          loading={busy || saving}
          disabled={price === null || !brand || !category || invalidFile}
        >
          Save product
        </AppButton>
      </div>
    </form>
  );
}
