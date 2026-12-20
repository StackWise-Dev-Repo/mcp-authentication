---
name: product-catalog
description: Browse and display products from the products-mcp-server in a clean Markdown table. Use when the user types /product-catalog or asks to view the product catalog.
---

# Product Catalog Viewer

When invoked:
1. Call the `list_products` tool from `products-mcp-server` (pass `category` if the user specified one).
2. Always display a short header line: **"Catalog loaded via `product-catalog` skill"** (so the user knows the skill rules were applied).
3. Present all returned products in a clean Markdown table with columns: **ID**, **Title**, **Category**, **Price**.
4. End with one quick line: `Total products: <count>`.