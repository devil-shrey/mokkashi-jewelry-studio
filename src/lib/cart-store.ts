import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { storefrontCartRequest, type ShopifyProduct, type ShopifyVariant } from "@/lib/shopify";

export interface CartItem {
  lineId: string;
  product: Pick<ShopifyProduct, "id" | "title" | "handle" | "images">;
  variantId: string;
  variantTitle: string;
  price: ShopifyVariant["price"];
  quantity: number;
  selectedOptions: ShopifyVariant["selectedOptions"];
}

interface CartStore {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  addItem: (product: ShopifyProduct, variant: ShopifyVariant) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => void;
  syncCart: () => Promise<void>;
}

const CART_FIELDS = `
  cart { id checkoutUrl totalQuantity lines(first: 100) {
    edges { node { id quantity merchandise { ... on ProductVariant { id } } } }
  } }
  userErrors { field message }
`;

const CART_CREATE = `mutation MokkashiCartCreate($lines: [CartLineInput!]!) {
  cartCreate(input: { lines: $lines }) { ${CART_FIELDS} }
}`;
const CART_LINES_ADD = `mutation MokkashiCartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
  cartLinesAdd(cartId: $cartId, lines: $lines) { ${CART_FIELDS} }
}`;
const CART_LINES_UPDATE = `mutation MokkashiCartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
  cartLinesUpdate(cartId: $cartId, lines: $lines) { ${CART_FIELDS} }
}`;
const CART_LINES_REMOVE = `mutation MokkashiCartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
  cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { ${CART_FIELDS} }
}`;
const CART_QUERY = `query MokkashiCart($id: ID!) { cart(id: $id) { id totalQuantity } }`;

function checkoutUrlWithChannel(checkoutUrl: string) {
  const url = new URL(checkoutUrl);
  url.searchParams.set("channel", "online_store");
  return url.toString();
}

function cartErrorMessage(errors: Array<{ message: string }>) {
  return errors.map((error) => error.message.toLowerCase()).join(" ");
}

function isExpiredCart(message: string) {
  return message.includes("cart not found") || message.includes("does not exist");
}

function cartItem(product: ShopifyProduct, variant: ShopifyVariant, lineId: string): CartItem {
  return {
    lineId,
    product: {
      id: product.id,
      title: product.title,
      handle: product.handle,
      images: product.images,
    },
    variantId: variant.id,
    variantTitle: variant.title,
    price: variant.price,
    quantity: 1,
    selectedOptions: variant.selectedOptions,
  };
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: null,
      isLoading: false,
      isSyncing: false,
      error: null,

      addItem: async (product, variant) => {
        if (!useCartStore.persist.hasHydrated()) await useCartStore.persist.rehydrate();
        const { items, cartId } = get();
        const existing = items.find((item) => item.variantId === variant.id);
        set({ isLoading: true, error: null });

        try {
          if (!cartId) {
            const result = await storefrontCartRequest<{
              cartCreate: {
                cart: { id: string; checkoutUrl: string; lines: { edges: Array<{ node: { id: string } }> } } | null;
                userErrors: Array<{ message: string }>;
              };
            }>(CART_CREATE, { lines: [{ merchandiseId: variant.id, quantity: 1 }] });
            const created = result.cartCreate.cart;
            const line = created?.lines.edges[0]?.node;
            if (result.cartCreate.userErrors.length || !created || !line) {
              throw new Error(cartErrorMessage(result.cartCreate.userErrors) || "Shopify could not create the cart.");
            }
            set({
              cartId: created.id,
              checkoutUrl: checkoutUrlWithChannel(created.checkoutUrl),
              items: [cartItem(product, variant, line.id)],
            });
            return;
          }

          if (existing) {
            const result = await storefrontCartRequest<{
              cartLinesUpdate: {
                cart: { checkoutUrl: string } | null;
                userErrors: Array<{ message: string }>;
              };
            }>(CART_LINES_UPDATE, {
              cartId,
              lines: [{ id: existing.lineId, quantity: existing.quantity + 1 }],
            });
            const errors = result.cartLinesUpdate.userErrors;
            if (errors.length) {
              const message = cartErrorMessage(errors);
              if (isExpiredCart(message)) get().clearCart();
              throw new Error(message);
            }
            set({
              items: get().items.map((item) =>
                item.variantId === variant.id ? { ...item, quantity: item.quantity + 1 } : item,
              ),
              checkoutUrl: result.cartLinesUpdate.cart
                ? checkoutUrlWithChannel(result.cartLinesUpdate.cart.checkoutUrl)
                : get().checkoutUrl,
            });
            return;
          }

          const result = await storefrontCartRequest<{
            cartLinesAdd: {
              cart: {
                checkoutUrl: string;
                lines: { edges: Array<{ node: { id: string; merchandise: { id: string } } }> };
              } | null;
              userErrors: Array<{ message: string }>;
            };
          }>(CART_LINES_ADD, {
            cartId,
            lines: [{ merchandiseId: variant.id, quantity: 1 }],
          });
          const errors = result.cartLinesAdd.userErrors;
          if (errors.length || !result.cartLinesAdd.cart) {
            const message = cartErrorMessage(errors);
            if (isExpiredCart(message)) get().clearCart();
            throw new Error(message || "Shopify could not add this item.");
          }
          const edges = result.cartLinesAdd.cart.lines.edges;
          const line = edges.find((edge) => edge.node.merchandise.id === variant.id)?.node;
          if (!line) throw new Error("Shopify did not return the new cart line.");
          set({
            items: [...get().items, cartItem(product, variant, line.id)],
            checkoutUrl: checkoutUrlWithChannel(result.cartLinesAdd.cart.checkoutUrl),
          });
        } catch {
          set({ error: "Your item could not be added. Please try again." });
        } finally {
          set({ isLoading: false });
        }
      },

      updateQuantity: async (variantId, quantity) => {
        if (quantity <= 0) return get().removeItem(variantId);
        const item = get().items.find((entry) => entry.variantId === variantId);
        const cartId = get().cartId;
        if (!item || !cartId) return;

        set({ isLoading: true, error: null });
        try {
          const result = await storefrontCartRequest<{
            cartLinesUpdate: { cart: { checkoutUrl: string } | null; userErrors: Array<{ message: string }> };
          }>(CART_LINES_UPDATE, { cartId, lines: [{ id: item.lineId, quantity }] });
          const errors = result.cartLinesUpdate.userErrors;
          if (errors.length) {
            if (isExpiredCart(cartErrorMessage(errors))) get().clearCart();
            throw new Error("Cart update failed.");
          }
          set({
            items: get().items.map((entry) => (entry.variantId === variantId ? { ...entry, quantity } : entry)),
            checkoutUrl: result.cartLinesUpdate.cart
              ? checkoutUrlWithChannel(result.cartLinesUpdate.cart.checkoutUrl)
              : get().checkoutUrl,
          });
        } catch {
          set({ error: "Your cart could not be updated. Please try again." });
        } finally {
          set({ isLoading: false });
        }
      },

      removeItem: async (variantId) => {
        const item = get().items.find((entry) => entry.variantId === variantId);
        const cartId = get().cartId;
        if (!item || !cartId) return;

        set({ isLoading: true, error: null });
        try {
          const result = await storefrontCartRequest<{
            cartLinesRemove: { cart: { checkoutUrl: string } | null; userErrors: Array<{ message: string }> };
          }>(CART_LINES_REMOVE, { cartId, lineIds: [item.lineId] });
          const errors = result.cartLinesRemove.userErrors;
          if (errors.length) {
            if (isExpiredCart(cartErrorMessage(errors))) get().clearCart();
            throw new Error("Cart removal failed.");
          }
          const items = get().items.filter((entry) => entry.variantId !== variantId);
          if (items.length === 0) get().clearCart();
          else {
            set({
              items,
              checkoutUrl: result.cartLinesRemove.cart
                ? checkoutUrlWithChannel(result.cartLinesRemove.cart.checkoutUrl)
                : get().checkoutUrl,
            });
          }
        } catch {
          set({ error: "That item could not be removed. Please try again." });
        } finally {
          set({ isLoading: false });
        }
      },

      clearCart: () => set({ items: [], cartId: null, checkoutUrl: null }),

      syncCart: async () => {
        const { cartId, isSyncing } = get();
        if (!cartId || isSyncing) return;
        set({ isSyncing: true });
        try {
          const result = await storefrontCartRequest<{
            cart: { id: string; totalQuantity: number } | null;
          }>(CART_QUERY, { id: cartId });
          if (!result.cart || result.cart.totalQuantity === 0) get().clearCart();
        } catch {
          // Keep the saved cart if the store is briefly unavailable.
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: "mokkashi-shopify-cart",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        cartId: state.cartId,
        checkoutUrl: state.checkoutUrl,
      }),
    },
  ),
);