import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PhotoStudio } from "@/components/photo-studio";
import { JewelleryInspiration } from "@/components/jewellery-inspiration";
import bridalPhoto from "@/assets/bridal-red.jpg.asset.json";
import { useCartStore } from "@/lib/cart-store";
import { getProducts, type ShopifyProduct } from "@/lib/shopify";

const categories = [
  { label: "All pieces", value: "all" },
  { label: "Earrings", value: "earrings" },
  { label: "Necklaces", value: "necklaces" },
  { label: "Bangles", value: "bangles" },
  { label: "Rings", value: "rings" },
  { label: "Bridal", value: "bridal" },
];

function productsQueryOptions() {
  return { queryKey: ["shopify", "products"], queryFn: getProducts };
}

export const Route = createFileRoute("/")({
  validateSearch: (search): { q?: string; category?: string } => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions()),
  component: Index,
  errorComponent: CatalogError,
  head: () => ({
    meta: [
      { title: "Mokkashi — Indian Artificial Jewellery" },
      { name: "description", content: "Browse Indian-inspired artificial jewellery and explore custom styling ideas with Mokkashi." },
      { property: "og:title", content: "Mokkashi — Indian Artificial Jewellery" },
      { property: "og:description", content: "Browse Indian-inspired artificial jewellery and explore custom styling ideas with Mokkashi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function matchesCategory(product: ShopifyProduct, category: string) {
  if (!category || category === "all") return true;
  const text = `${product.productType} ${product.tags.join(" ")} ${product.title}`.toLowerCase();
  if (category === "bridal") return /bridal|wedding|kundan|polki/.test(text);
  return text.includes(category.slice(0, -1)) || text.includes(category);
}

function ProductCard({ product }: { product: ShopifyProduct }) {
  const addItem = useCartStore((state) => state.addItem);
  const isLoading = useCartStore((state) => state.isLoading);
  const variant = product.variants.edges.find((edge) => edge.node.availableForSale)?.node;
  const image = product.images.edges[0]?.node;
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: product.priceRange.minVariantPrice.currencyCode,
    maximumFractionDigits: 0,
  }).format(Number(product.priceRange.minVariantPrice.amount));

  return (
    <article className="product-card">
      <Link to="/product/$handle" params={{ handle: product.handle }} className="product-card__image-link" aria-label={`View ${product.title}`}>
        {image ? (
          <img className="product-card__image" src={image.url} alt={image.altText ?? product.title} width={480} height={585} loading="lazy" />
        ) : (
          <span className="product-card__placeholder">A piece to love</span>
        )}
      </Link>
      <div className="product-card__details">
        <div>
          <Link to="/product/$handle" params={{ handle: product.handle }} className="product-card__title">{product.title}</Link>
          <p className="product-card__type">{product.productType || "Mokkashi jewellery"}</p>
        </div>
        <p className="product-card__price">{price}</p>
      </div>
      <button className="product-card__add" disabled={!variant || isLoading} onClick={() => variant && void addItem(product, variant)}>
        {variant ? (isLoading ? "Adding…" : "Add to bag") : "Currently unavailable"}
      </button>
    </article>
  );
}

function Index() {
  const { data: products } = useSuspenseQuery(productsQueryOptions());
  const { q = "", category = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [draftQuery, setDraftQuery] = useState(q);

  useEffect(() => setDraftQuery(q), [q]);

  const filteredProducts = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch = !needle || [product.title, product.description, product.productType, ...product.tags].join(" ").toLowerCase().includes(needle);
      return matchesSearch && matchesCategory(product, category);
    });
  }, [products, q, category]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = draftQuery.trim();
    void navigate({
      search: (previous) => {
        const { q: _previousQuery, ...rest } = previous;
        return value ? { ...rest, q: value } : rest;
      },
    });
  };

  const chooseCategory = (value: string) => {
    void navigate({
      search: (previous) => {
        const { category: _previousCategory, ...rest } = previous;
        return value === "all" ? rest : { ...rest, category: value };
      },
    });
  };

  const resetFilters = () => {
    setDraftQuery("");
    void navigate({ search: {} });
  };

  return (
    <div className="home-page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__glitter" aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <span key={index}>✦</span>)}</div>
        <div className="hero__copy">
          <p className="hero__eyebrow">A modern heirloom, made for you</p>
          <h1 id="hero-title">A little gold.<br /><em>A lot of you.</em></h1>
          <p className="hero__description">Indian-inspired jewellery for every version of you — from a quiet everyday glow to the moment everyone remembers.</p>
          <div className="hero__actions">
            <Link className="hero__button" to="/" hash="collection">Explore the collection <ArrowRight aria-hidden="true" /></Link>
            <Link className="hero__secondary" to="/" hash="design-studio">Find your own design</Link>
          </div>
        </div>
        <div className="hero__art" aria-hidden="true">
          <span className="hero__corner">Inspired by India</span>
          <img className="hero__jewellery" src={bridalPhoto.url} alt="" width={720} height={900} fetchPriority="high" />
          <span className="hero__art-caption">Adorn the everyday</span>
        </div>
      </section>

      <section className="category-strip" aria-label="Shop jewellery categories">
        <span className="category-strip__intro">Find the feeling you’re after.</span>
        <div className="category-list">
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`category-chip${category === item.value || (!category && item.value === "all") ? " category-chip--active" : ""}`}
              aria-pressed={category === item.value || (!category && item.value === "all")}
              onClick={() => chooseCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="collection-section section-wrap" id="collection" aria-labelledby="collection-heading">
        <div className="section-heading">
          <p className="eyebrow">The Mokkashi edit</p>
          <h2 id="collection-heading">Pieces with a little <em>more meaning.</em></h2>
          <p>Discover the collection, shaped by the color, craft, and celebration of India.</p>
        </div>
        <div className="collection-toolbar">
          <form className="search-box" role="search" onSubmit={submitSearch}>
            <Search aria-hidden="true" />
            <input aria-label="Search jewellery" type="search" placeholder="Search the collection" value={draftQuery} onChange={(event) => setDraftQuery(event.currentTarget.value)} />
            <Button type="submit" size="sm" variant="ghost">Search</Button>
          </form>
          <span className="collection-toolbar__count">{products.length ? `${filteredProducts.length} ${filteredProducts.length === 1 ? "piece" : "pieces"}` : "Style inspiration"}</span>
        </div>

        {filteredProducts.length ? (
          <div className="product-grid">
            {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : products.length > 0 ? (
          <div className="collection-empty" role="status">
            <div>
              <span className="collection-empty__ornament" />
              <h3>No products found</h3>
              <p>{products.length === 0 ? "The Mokkashi collection is getting ready. Real Shopify products will appear here as soon as they’re added." : "Try another search or category to explore the collection."}</p>
              {(q || category !== "all") && <button className="collection-empty__reset" onClick={resetFilters}>Clear search and category</button>}
            </div>
          </div>
        ) : null}
        <JewelleryInspiration category={category} query={q} />
      </section>

      <PhotoStudio />
    </div>
  );
}

function CatalogError() {
  return (
    <section className="collection-empty section-wrap" role="alert">
      <div>
        <span className="collection-empty__ornament" />
        <h3>The collection couldn’t load</h3>
        <p>Please refresh in a moment. Your shopping bag is still here.</p>
      </div>
    </section>
  );
}