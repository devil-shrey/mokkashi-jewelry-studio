import { Link } from "@tanstack/react-router";

import { CartDrawer } from "@/components/cart-drawer";
import { LotusEmblem } from "@/components/brand-mark";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <nav className="site-header__nav site-header__nav--left" aria-label="Main navigation">
          <Link to="/" hash="collection">Shop</Link>
          <Link to="/" hash="design-studio">Design studio</Link>
        </nav>
        <Link to="/" className="wordmark" aria-label="Mokkashi home">
          <LotusEmblem className="wordmark__emblem" />
          <span>Mokkashi</span>
          <small>INDIAN ARTIFICIAL JEWELLERY</small>
        </Link>
        <div className="site-header__actions">
          <Link to="/" hash="collection" className="site-header__discover">Discover pieces</Link>
          <CartDrawer />
        </div>
      </div>
      <div className="site-header__mobile-nav">
        <Link to="/" hash="collection">Shop</Link>
        <Link to="/" hash="design-studio">Design studio</Link>
        <Link to="/" hash="collection">Categories</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__main">
        <div>
          <Link to="/" className="site-footer__wordmark">
            <LotusEmblem className="site-footer__emblem" />
            <span>Mokkashi</span>
          </Link>
          <p>Jewellery for the stories you wear.</p>
        </div>
        <div className="site-footer__links">
          <Link to="/" hash="collection">Shop the collection</Link>
          <Link to="/" hash="design-studio">Find your design</Link>
          <Link to="/" hash="top">Back to top ↑</Link>
        </div>
      </div>
      <div className="site-footer__bottom"><span>Made for moments, inspired by India.</span><span>© {new Date().getFullYear()} Mokkashi</span></div>
    </footer>
  );
}