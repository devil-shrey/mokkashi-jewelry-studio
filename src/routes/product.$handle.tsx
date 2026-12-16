import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { useCartStore } from "@/lib/cart-store";
import { getProductByHandle } from "@/lib/shopify";

export const Route = createFileRoute("/product/$handle")({
  loader: async ({ params }) => {
    const product = await getProductByHandle(params.handle);
    if (!product) throw notFound();
    return product;
  },
  notFoundComponent: ProductNotFound,
  component: ProductPage,
  head: ({ loaderData }) => {
    const image = loaderData?.images.edges[0]?.node.url;
    return {
      meta: [
        { title: loaderData ? `${loaderData.title} — Mokkashi` : "Mokkashi jewellery" },
        { name: "description", content: loaderData?.description || "Explore Indian-inspired artificial jewellery from Mokkashi." },
        { property: "og:title", content: loaderData ? `${loaderData.title} — Mokkashi` : "Mokkashi jewellery" },
        { property: "og:description", content: loaderData?.description || "Explore Indian-inspired artificial jewellery from Mokkashi." },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
    };
  },
});

function ProductPage() {
  const product = Route.useLoaderData();
  const addItem = useCartStore((state) => state.addItem);
  const isLoading = useCartStore((state) => state.isLoading);
  const cartError = useCartStore((state) => state.error);
  const variants = product.variants.edges.map((edge) => edge.node);
  const [selectedId, setSelectedId] = useState(variants.find((variant) => variant.availableForSale)?.id ?? "");
  const selected = variants.find((variant) => variant.id === selectedId);
  const image = product.images.edges[0]?.node;
  const displayPrice = selected?.price ?? product.priceRange.minVariantPrice;
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: displayPrice.currencyCode,
    maximumFractionDigits: 0,
  }).format(Number(displayPrice.amount));

  useEffect(() => {
    setSelectedId(variants.find((variant) => variant.availableForSale)?.id ?? "");
  }, [product.id]);

  return (
    <section className="product-page">
      <Link to="/" hash="collection" className="product-page__back"><ArrowRight aria-hidden="true" /> Back to the collection</Link>
      <div className="product-detail">
        <div className="product-detail__image">
          {image ? <img src={image.url} alt={image.altText ?? product.title} width={760} height={880} fetchPriority="high" /> : <span className="product-card__placeholder">A piece to love</span>}
        </div>
        <div className="product-detail__content">
          <p className="product-detail__category">{product.productType || "Mokkashi jewellery"}</p>
          <h1>{product.title}</h1>
          <p className="product-detail__price">{price}</p>
          <p className="product-detail__description">{product.description || "A little detail can change the whole feeling."}</p>
          {variants.length > 0 && (
            <div className="product-detail__option">
              <label htmlFor="product-variant">Choose an option</label>
              <select id="product-variant" value={selectedId} onChange={(event) => setSelectedId(event.currentTarget.value)}>
                {variants.map((variant) => (
                  <option key={variant.id} value={variant.id} disabled={!variant.availableForSale}>
                    {variant.title}{variant.availableForSale ? "" : " — unavailable"}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button className="product-detail__add" disabled={!selected?.availableForSale || isLoading} onClick={() => selected && void addItem(product, selected)}>
            {!selected?.availableForSale ? "Currently unavailable" : isLoading ? "Adding to bag…" : "Add to bag"}
          </button>
          {cartError && <p className="photo-message--error" role="alert">{cartError}</p>}
          <p className="product-detail__note">Secure checkout through Shopify · Shipping and taxes calculated at checkout</p>
        </div>
      </div>
    </section>
  );
}

function ProductNotFound() {
  return (
    <section className="not-found">
      <p className="eyebrow">A little detour</p>
      <h1>This piece isn’t here just yet.</h1>
      <p>It may have moved or sold out. Let’s find another treasure.</p>
      <Link to="/" hash="collection">Return to the collection</Link>
    </section>
  );
}