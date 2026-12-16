import { useEffect, useState } from "react";
import { ArrowUpRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCartStore } from "@/lib/cart-store";

function formatPrice(amount: string, currencyCode: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: currencyCode }).format(Number(amount));
}

export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const { items, isLoading, isSyncing, error, updateQuantity, removeItem, syncCart, checkoutUrl } = useCartStore();
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + Number(item.price.amount) * item.quantity, 0);
  const currencyCode = items[0]?.price.currencyCode ?? "INR";

  useEffect(() => {
    if (open) void syncCart();
  }, [open, syncCart]);

  const handleCheckout = () => {
    if (!checkoutUrl) return;
    window.open(checkoutUrl, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="bag-button" variant="outline" aria-label={`Shopping bag, ${itemCount} items`}>
          <ShoppingBag aria-hidden="true" />
          <span className="bag-button__label">Bag</span>
          <span className="bag-button__count">{itemCount}</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="cart-drawer" side="right">
        <SheetHeader className="cart-drawer__heading">
          <SheetTitle>Your bag</SheetTitle>
          <SheetDescription>
            {itemCount === 0 ? "A little room for something lovely." : `${itemCount} piece${itemCount === 1 ? "" : "s"} selected`}
          </SheetDescription>
        </SheetHeader>
        <div className="cart-drawer__body">
          {items.length === 0 ? (
            <div className="cart-empty">
              <ShoppingBag aria-hidden="true" />
              <p>Your bag is waiting for its first treasure.</p>
            </div>
          ) : (
            <div className="cart-lines">
              {items.map((item) => {
                const image = item.product.images.edges[0]?.node;
                return (
                  <article className="cart-line" key={item.variantId}>
                    <div className="cart-line__image">
                      {image ? <img src={image.url} alt={image.altText ?? item.product.title} width={88} height={104} /> : <span>Image to come</span>}
                    </div>
                    <div className="cart-line__details">
                      <p className="cart-line__name">{item.product.title}</p>
                      <p className="cart-line__variant">{item.variantTitle}</p>
                      <p className="cart-line__price">{formatPrice(item.price.amount, item.price.currencyCode)}</p>
                      <div className="cart-quantity" aria-label={`Quantity for ${item.product.title}`}>
                        <button aria-label={`Decrease ${item.product.title} quantity`} disabled={isLoading} onClick={() => void updateQuantity(item.variantId, item.quantity - 1)}>
                          <Minus aria-hidden="true" />
                        </button>
                        <span>{item.quantity}</span>
                        <button aria-label={`Increase ${item.product.title} quantity`} disabled={isLoading} onClick={() => void updateQuantity(item.variantId, item.quantity + 1)}>
                          <Plus aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <button className="cart-line__remove" aria-label={`Remove ${item.product.title}`} disabled={isLoading} onClick={() => void removeItem(item.variantId)}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
        {error && <p className="cart-drawer__error" role="alert">{error}</p>}
        {items.length > 0 && (
          <div className="cart-drawer__footer">
            <div className="cart-drawer__total"><span>Subtotal</span><strong>{formatPrice(String(total), currencyCode)}</strong></div>
            <p>Shipping and any applicable taxes are calculated at checkout.</p>
            <Button className="cart-checkout" size="lg" onClick={handleCheckout} disabled={!checkoutUrl || isLoading || isSyncing}>
              {isLoading || isSyncing ? "Updating your bag…" : "Continue to secure checkout"}
              {!isLoading && !isSyncing && <ArrowUpRight aria-hidden="true" />}
            </Button>
            <p className="cart-drawer__secure">Checkout securely with Shopify</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}