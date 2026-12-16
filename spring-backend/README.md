# Mokkashi Spring Boot catalog API

This separate Java 21 service reads Mokkashi's published Shopify products and returns the same product fields the storefront uses. It never writes to the Shopify store.

## Run locally

Set these environment variables in the service environment:

- `SHOPIFY_STORE_DOMAIN` — `pfz7-jbq558-yv.myshopify.com`
- `SHOPIFY_API_VERSION` — `2026-10`
- `SHOPIFY_STOREFRONT_ACCESS_TOKEN` — the Storefront API token, stored as a deployment secret
- `MOKKASHI_ALLOWED_ORIGINS` — comma-separated website origins allowed to read the public catalog
- `PORT` — optional; defaults to `8081`

Start the service with `mvn spring-boot:run`. The browser storefront switches its catalog reads to this API when `VITE_SPRING_API_URL` is set to the service's base URL; leave it unset to use Shopify directly while developing.

The API exposes read-only `GET /api/products` and `GET /api/products/{handle}` endpoints. It returns only the products Shopify makes available through its Storefront API.