---
name: product-category
description: Filter, group, and compare products by category using products-mcp-server. Use when the user asks for categories, category counts, or invokes /product-category.
---

# Product Category

Group and filter catalog items by category using `products-mcp-server`.

## When to Use

- User asks which categories exist or wants products grouped by category.
- User invokes `/product-category` with a category name (for example, `/product-category electronics`).
- User wants price ranges or item counts per category.

## Steps

1. Call `list_products` (with `category` if a specific one was requested; otherwise fetch all products to derive categories).
2. Start the response with: `Categories loaded via product-category skill`.
3. Group products by `category` and show a summary table with columns: `Category`, `Count`, `Min Price`, `Max Price`.
4. List the matching products under each requested category with their `ID` and `Title`.

## Gotchas

- Match category names carefully against returned items instead of guessing empty categories.
- Report clearly if the server returns zero products for the requested filter.