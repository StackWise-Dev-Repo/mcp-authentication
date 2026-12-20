---
name: product-catalog
description: Browse and display products from products-mcp-server in a clean table. Use when the user asks to view the product catalog, list products, or invoke /product-catalog.
---

# Product Catalog

Retrieve and display items from the connected `products-mcp-server` catalog.

## When to Use

- User asks to view all products or browse the catalog.
- User invokes `/product-catalog` with or without a category filter.
- User wants a quick price or ID lookup across the catalog.

## Steps

1. Call `list_products` from `products-mcp-server` (pass `category` if the user gave one).
2. If the user asked for a specific 14-digit product ID, call `get_product_by_id` to verify exact details.
3. Start the response with: `Catalog loaded via product-catalog skill`.
4. Render a Markdown table with columns: `ID`, `Title`, `Category`, `Price`.
5. End with: `Total products: <count>`.

## Gotchas

- Never invent product IDs or prices if the MCP call returns an error.
- If `products://catalog` is available as a resource, use it only as a fallback when `list_products` fails.