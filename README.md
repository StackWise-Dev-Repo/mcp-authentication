# API MCP Project

An Express API and Model Context Protocol (MCP) server for a product catalog stored in `src/database/db.json`.

## Setup

Install dependencies and configure these variables in `.env`:

```env
BETTER_AUTH_SECRET=your-secret
BETTER_AUTH_URL=http://localhost:3000
HOST=http://localhost:3000
PORT=3000
```

Start the development server:

```sh
npm install
npm run server:dev
```

Type-check the project with `npm run server:typecheck` or build it with `npm run server:build`.

## Capabilities

- REST API: `GET /api/products`, `GET /api/products/:id`, and `PATCH /api/products/:id`
- MCP endpoint: `/mcp` (authenticated)
- MCP tools: `list_products`, `get_product_by_id`, and `update_product` (admin only)
- MCP resource: `products://catalog`
- MCP prompt: `product_catalog_assistant`

Product updates made through the MCP tool can change a product's title and price.

## Check skills 

npx skills add StackWise-Dev-Repo/mcp-authentication --list
npx skills add StackWise-Dev-Repo/mcp-authentication --skill product-catalog --skill product-category
