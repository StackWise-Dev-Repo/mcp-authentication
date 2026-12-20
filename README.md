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

## Using MCP Data and Skills

The MCP server provides catalog data, tools, resources, and prompts. When using Claude Code, Warp, or another compatible command-line tool, place a skill in `.claude/skills/<skill-name>/SKILL.md`. The tool can then automatically discover and use the skill.

If you want a skill to be available through a chat command such as `/product-catalog`, mention that command in the skill's `SKILL.md` file.

### Working in Claude Web or a Web-Based Tool

Use the MCP server's resources and prompts for catalog data and guided interactions. You can also manually upload or add the skill to the web tool.

If your tool supports a skills folder, add the skill there. Otherwise, add the skill directly to the web model or its skill configuration.

## MCP Configuration

Add the MCP server to a compatible tool with a configuration like this:

```json
{
  "products-mcp": {
    "url": "https://a47e-2402-e000-b17-246-70f6-20d6-b1cb-1f3.ngrok-free.app/mcp"
  }
}
```

Replace the URL with the public URL of your running MCP server.

## Managing Repository Skills

List the skills available in this repository:

```sh
npx skills add <owner>/<repo> --list
```

Install one or more specific skills:

```sh
npx skills add <owner>/<repo> --skill product-catalog
npx skills add <owner>/<repo> --skill product-catalog --skill product-category
```

Install a skill globally or target it for a specific agent:

```sh
npx skills add <owner>/<repo> --skill product-catalog -g --agent claude-code
```

List skills for a specific branch:

```sh
npx skills add StackWise-Dev-Repo/mcp-authentication#mcp-with-skills --list
```

## Skills CLI Help

Show general help:

```sh
npx skills --help
npx skills <command> --help
```

List repository skills without installing them:

```sh
npx skills add <owner>/<repo> --list
```

List installed skills:

```sh
npx skills list
```

Check for updates:

```sh
npx skills check
npx skills update
```

Remove an installed skill:

```sh
npx skills remove product-catalog
```
