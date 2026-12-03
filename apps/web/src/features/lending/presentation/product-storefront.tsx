"use client";

import * as React from "react";
import {
  AppButton,
  AppCheckbox,
  AppCurrencyInput,
  AppFinancialAmount,
  AppIcons,
  AppInput,
  AppSelect,
  AppStatePanel,
} from "@lendflow/react-ui";
import type { CatalogProduct } from "../domain/lending-repository";
import { LiveLink } from "./common";
import { ProductPhoto } from "./product-photo";

type Sort = "name" | "price-asc" | "price-desc";
const pageSize = 12;

export function ProductStorefront({
  products,
  onSelect,
}: {
  products: CatalogProduct[];
  onSelect: (product: CatalogProduct) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string | null>(null);
  const [brands, setBrands] = React.useState<string[]>([]);
  const [minimum, setMinimum] = React.useState<number | null>(null);
  const [maximum, setMaximum] = React.useState<number | null>(null);
  const [sort, setSort] = React.useState<Sort>("name");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const filterId = React.useId();
  const categories = Array.from(
    new Map(products.map((p) => [p.categoryId, p.category])).entries(),
  ).sort((a, b) => a[1].localeCompare(b[1]));
  const availableBrands = Array.from(
    new Map(products.map((p) => [p.brandId, p.brand])).entries(),
  ).sort((a, b) => a[1].localeCompare(b[1]));
  const query = search.trim().toLocaleLowerCase();
  const filterCount =
    brands.length + Number(minimum !== null) + Number(maximum !== null);
  const hasFilters = Boolean(query || category || filterCount);
  const invalidPriceRange =
    minimum !== null && maximum !== null && minimum > maximum;
  const filtered = products
    .filter(
      (p) =>
        (!category || p.categoryId === category) &&
        (!brands.length || brands.includes(p.brandId)) &&
        (minimum === null || p.price >= minimum) &&
        (maximum === null || p.price <= maximum) &&
        (!query ||
          `${p.name} ${p.code} ${p.brand} ${p.category} ${p.description}`
            .toLocaleLowerCase()
            .includes(query)),
    )
    .sort((a, b) => {
      const priceDifference =
        sort === "price-asc"
          ? a.price - b.price
          : sort === "price-desc"
            ? b.price - a.price
            : 0;
      return (
        priceDifference ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id)
      );
    });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const collectionName =
    categories.find(([id]) => id === category)?.[1] ?? "All products";
  function reset() {
    setSearch("");
    setCategory(null);
    setBrands([]);
    setMinimum(null);
    setMaximum(null);
    setPage(1);
  }
  function toggleBrand(id: string) {
    setBrands((values) =>
      values.includes(id)
        ? values.filter((value) => value !== id)
        : [...values, id],
    );
    setPage(1);
  }
  return (
    <div className="product-shop">
      <header className="shop-header">
        <div className="shop-wordmark">
          <AppIcons.ShoppingBag aria-hidden />
          <span>
            lendflow<span className="shop-wordmark-divider">/</span>
            <span className="shop-wordmark-label">shop</span>
          </span>
        </div>
        <div className="shop-header-links">
          <LiveLink href="/orders" variant="ghost" leadingIcon="ShoppingBag">
            My orders
          </LiveLink>
        </div>
      </header>

      <section className="shop-collection" aria-labelledby="shop-title">
        <div className="shop-collection-copy">
          <p className="shop-eyebrow">The LendFlow collection</p>
          <h1 id="shop-title">
            Find your next
            <br />
            <span>everyday essential.</span>
          </h1>
          <p>
            Explore the collection. Find what fits your day.
            <br className="shop-desktop-break" /> Review every detail before you
            order.
          </p>
          <a className="shop-collection-link" href="#shop-products">
            Shop the collection <AppIcons.ArrowDownRight aria-hidden />
          </a>
        </div>
        <div className="shop-collection-note">
          <AppIcons.ShoppingBag aria-hidden className="shop-collection-mark" />
          <div className="shop-collection-note-copy">
            <span className="shop-eyebrow">Simple from the start</span>
            <p>Browse. Review. Order.</p>
            <span>Staff will arrange fulfillment with you.</span>
          </div>
        </div>
      </section>

      <nav className="shop-categories" aria-label="Shop categories">
        <button
          type="button"
          className={!category ? "shop-category active" : "shop-category"}
          aria-pressed={!category}
          onClick={() => {
            setCategory(null);
            setPage(1);
          }}
        >
          All products <span>{products.length}</span>
        </button>
        {categories.map(([id, name]) => (
          <button
            type="button"
            key={id}
            className={
              category === id ? "shop-category active" : "shop-category"
            }
            aria-pressed={category === id}
            onClick={() => {
              setCategory(id);
              setPage(1);
            }}
          >
            {name}
            <span>{products.filter((p) => p.categoryId === id).length}</span>
          </button>
        ))}
      </nav>

      <section
        id="shop-products"
        className="shop-products-section"
        aria-labelledby="shop-collection-title"
      >
        <div className="shop-collection-heading">
          <div>
            <p className="shop-eyebrow">Explore the collection</p>
            <h2 id="shop-collection-title">{collectionName}</h2>
          </div>
          <p role="status" aria-live="polite" aria-atomic="true">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
        </div>
        <div className="shop-toolbar">
          <div className="shop-search">
            <AppIcons.Search aria-hidden />
            <AppInput
              label="Search products"
              type="search"
              value={search}
              placeholder="Search the collection"
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <AppButton
            className="shop-filter-toggle"
            variant="outline"
            leadingIcon="SlidersHorizontal"
            aria-expanded={filtersOpen}
            aria-controls={filterId}
            onClick={() => setFiltersOpen((value) => !value)}
          >
            Filters{filterCount > 0 ? ` (${filterCount})` : ""}
          </AppButton>
          <div className="shop-sort">
            <AppSelect
              label="Sort products"
              value={sort}
              onValueChange={(value) => {
                setSort(value as Sort);
                setPage(1);
              }}
              options={[
                { value: "name", label: "Name, A–Z" },
                { value: "price-asc", label: "Price, low to high" },
                { value: "price-desc", label: "Price, high to low" },
              ]}
            />
          </div>
        </div>
        <div className="shop-browse-layout">
          <aside
            id={filterId}
            className={`shop-filters ${filtersOpen ? "is-open" : ""}`}
            aria-label="Product filters"
          >
            <div className="shop-filters-heading">
              <h3>Filters</h3>
              {hasFilters && (
                <button type="button" onClick={reset}>
                  Clear all
                </button>
              )}
            </div>
            <fieldset className="shop-filter-group">
              <legend>Brand</legend>
              {availableBrands.length ? (
                availableBrands.map(([id, name]) => (
                  <label className="shop-brand-option" key={id}>
                    <AppCheckbox
                      checked={brands.includes(id)}
                      onCheckedChange={() => toggleBrand(id)}
                    />
                    <span>{name}</span>
                    <span className="shop-option-count">
                      {products.filter((p) => p.brandId === id).length}
                    </span>
                  </label>
                ))
              ) : (
                <p>No brands available yet.</p>
              )}
            </fieldset>
            <fieldset className="shop-filter-group shop-price-filter">
              <legend>Price range</legend>
              <AppCurrencyInput
                label="Minimum price (PHP)"
                valueMinor={minimum}
                onValueChange={(value) => {
                  setMinimum(value);
                  setPage(1);
                }}
                minMinor={0}
              />
              <span className="shop-price-to">to</span>
              <AppCurrencyInput
                label="Maximum price (PHP)"
                valueMinor={maximum}
                onValueChange={(value) => {
                  setMaximum(value);
                  setPage(1);
                }}
                minMinor={0}
              />
              {invalidPriceRange && (
                <p role="alert" className="field-error">
                  Maximum price must be at least the minimum.
                </p>
              )}
            </fieldset>
            <p className="shop-filter-note">
              <AppIcons.CircleCheck aria-hidden />
              <span>
                Review the price and quantity before placing your order.
              </span>
            </p>
          </aside>
          <div className="shop-results">
            {hasFilters && (
              <div
                className="shop-active-filters"
                aria-label="Active product filters"
              >
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    aria-label={`Remove search ${search}`}
                  >
                    “{search}”<AppIcons.X aria-hidden />
                  </button>
                )}
                {category && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategory(null);
                      setPage(1);
                    }}
                    aria-label={`Remove category ${collectionName}`}
                  >
                    {collectionName}
                    <AppIcons.X aria-hidden />
                  </button>
                )}
                {brands.map((id) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => toggleBrand(id)}
                    aria-label={`Remove brand ${availableBrands.find(([value]) => value === id)?.[1] ?? id}`}
                  >
                    {availableBrands.find(([value]) => value === id)?.[1] ?? id}
                    <AppIcons.X aria-hidden />
                  </button>
                ))}
                {minimum !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinimum(null);
                      setPage(1);
                    }}
                    aria-label="Remove minimum price"
                  >
                    From <AppFinancialAmount value={minimum} />
                    <AppIcons.X aria-hidden />
                  </button>
                )}
                {maximum !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setMaximum(null);
                      setPage(1);
                    }}
                    aria-label="Remove maximum price"
                  >
                    Up to <AppFinancialAmount value={maximum} />
                    <AppIcons.X aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  className="shop-clear-filters"
                  onClick={reset}
                >
                  Clear all
                </button>
              </div>
            )}
            {products.length === 0 ? (
              <AppStatePanel
                title="No products available"
                description="Available products will appear here when staff publish them."
              />
            ) : !visible.length ? (
              <div className="shop-no-results">
                <AppIcons.Search aria-hidden />
                <h3>No products match your filters</h3>
                <p>
                  Try another search or clear your filters to see the
                  collection.
                </p>
                <AppButton variant="outline" onClick={reset}>
                  Clear filters
                </AppButton>
              </div>
            ) : (
              <ul className="shop-product-grid" aria-label="Products">
                {visible.map((product) => (
                  <li key={product.id}>
                    <article
                      className="shop-product-card"
                      aria-labelledby={`${filterId}-${product.id}`}
                    >
                      <div className="shop-product-media">
                        <ProductPhoto
                          url={product.imageUrl}
                          name=""
                          hasImage={Boolean(product.imagePath)}
                        />
                        <button
                          type="button"
                          className="shop-media-action"
                          onClick={() => onSelect(product)}
                          aria-label={`View details for ${product.name}`}
                        />
                        <span className="shop-media-category" aria-hidden>
                          {product.category}
                        </span>
                        <span className="shop-quick-view" aria-hidden>
                          <AppIcons.ArrowUpRight />
                        </span>
                      </div>
                      <div className="shop-product-copy">
                        <p className="shop-product-brand">{product.brand}</p>
                        <h3 id={`${filterId}-${product.id}`}>
                          <button
                            type="button"
                            onClick={() => onSelect(product)}
                          >
                            {product.name}
                          </button>
                        </h3>
                        <p className="shop-product-description">
                          {product.description || product.category}
                        </p>
                        {product.availableQuantity !== undefined && (
                          <p>
                            {product.availableQuantity > 0
                              ? `${product.availableQuantity} available`
                              : product.allowPreorder
                                ? "For pre-order"
                                : "Out of stock"}
                          </p>
                        )}
                        <div className="shop-product-bottom">
                          <AppFinancialAmount value={product.price} />
                          <AppButton
                            variant="outline"
                            size="small"
                            disabled={
                              product.availableQuantity === 0 &&
                              !product.allowPreorder
                            }
                            aria-label={`${product.availableQuantity === 0 && product.allowPreorder ? "Pre-order" : "Order"} ${product.name}`}
                            onClick={() => onSelect(product)}
                            trailingIcon="Plus"
                          >
                            {product.availableQuantity === 0 &&
                            product.allowPreorder
                              ? "Pre-order now"
                              : "Order"}
                          </AppButton>
                        </div>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
            {totalPages > 1 && (
              <nav className="shop-pagination" aria-label="Product pages">
                <AppButton
                  variant="outline"
                  leadingIcon="ChevronLeft"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </AppButton>
                <span>
                  Page {currentPage} of {totalPages}
                </span>
                <AppButton
                  variant="outline"
                  trailingIcon="ChevronRight"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </AppButton>
              </nav>
            )}
          </div>
        </div>
      </section>
      <footer className="shop-footer">
        <span>Thoughtfully chosen. Simply ordered.</span>
        <span>Prices in Philippine pesos (PHP).</span>
      </footer>
    </div>
  );
}
