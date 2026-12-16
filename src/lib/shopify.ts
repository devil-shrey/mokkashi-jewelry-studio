export interface Money {
  amount: string;
  currencyCode: string;
}

export interface ShopifyImage {
  url: string;
  altText: string | null;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  price: Money;
  availableForSale: boolean;
  selectedOptions: Array<{ name: string; value: string }>;
}

export interface ShopifyProduct {
  id: string;
  title: string;
  description: string;
  handle: string;
  productType: string;
  tags: string[];
  priceRange: { minVariantPrice: Money };
  images: { edges: Array<{ node: ShopifyImage }> };
  variants: { edges: Array<{ node: ShopifyVariant }> };
  options: Array<{ name: string; values: string[] }>;
}

interface ShopifyResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

const SHOPIFY_API_VERSION = "2026-10";
const SHOPIFY_STORE_DOMAIN = "pfz7-jbq558-yv.myshopify.com";
const SHOPIFY_STOREFRONT_TOKEN = "9810f5401b09955c2a647215486d887a";
const SHOPIFY_STOREFRONT_URL = `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
const SPRING_API_BASE_URL = import.meta.env["VITE_SPRING_API_URL"]?.replace(/\/+$/, "");

const PRODUCT_FIELDS = `
  id
  title
  description
  handle
  productType
  tags
  priceRange { minVariantPrice { amount currencyCode } }
  images(first: 5) { edges { node { url altText } } }
  variants(first: 10) {
    edges {
      node {
        id
        title
        price { amount currencyCode }
        availableForSale
        selectedOptions { name value }
      }
    }
  }
  options { name values }
`;

async function storefrontRequest<T>(query: string, variables?: Record<string, string>) {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) throw new Error(`Shopify request failed (${response.status}).`);
  const result = (await response.json()) as ShopifyResponse<T>;
  if (result.errors?.length) throw new Error("Shopify could not load this catalog right now.");
  if (!result.data) throw new Error("Shopify returned no catalog data.");
  return result.data;
}

export async function getProducts() {
  if (SPRING_API_BASE_URL) {
    const response = await fetch(`${SPRING_API_BASE_URL}/api/products`);
    if (!response.ok) throw new Error("The Mokkashi catalog service is not available right now.");
    return (await response.json()) as ShopifyProduct[];
  }

  const result = await storefrontRequest<{
    products: { edges: Array<{ node: ShopifyProduct }> };
  }>(`query MokkashiProducts { products(first: 50) { edges { node { ${PRODUCT_FIELDS} } } } }`);
  return result.products.edges.map((edge) => edge.node);
}

export async function getProductByHandle(handle: string) {
  if (SPRING_API_BASE_URL) {
    const response = await fetch(`${SPRING_API_BASE_URL}/api/products/${encodeURIComponent(handle)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("The Mokkashi catalog service is not available right now.");
    return (await response.json()) as ShopifyProduct;
  }

  const result = await storefrontRequest<{ productByHandle: ShopifyProduct | null }>(
    `query MokkashiProduct($handle: String!) { productByHandle(handle: $handle) { ${PRODUCT_FIELDS} } }`,
    { handle },
  );
  return result.productByHandle;
}

export async function storefrontCartRequest<T>(query: string, variables: Record<string, unknown>) {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) throw new Error(`Shopify cart request failed (${response.status}).`);
  const result = (await response.json()) as ShopifyResponse<T>;
  if (result.errors?.length) throw new Error("Shopify could not update your cart.");
  if (!result.data) throw new Error("Shopify returned no cart data.");
  return result.data;
}