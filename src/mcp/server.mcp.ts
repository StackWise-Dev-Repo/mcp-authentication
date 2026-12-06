import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import path from "node:path";
import z from "zod";
import { readFile, writeFile } from "node:fs/promises";
import type { ProductsDataset } from "../types/product.types.js";

const DB_PATH = path.resolve(process.cwd(), "src/database/db.json");

async function readProducts() {
    const rawProducts = await readFile(DB_PATH, "utf-8")
    return JSON.parse(rawProducts) as ProductsDataset
}

export function createProductMCPServer(user: any): McpServer {

    const server = new McpServer({
        name: "products-mcp-server",
        version: "1.0.0"
    });

    // REGISTER TOOLS TO THE SERVER
    server.registerTool("list_products", {
      title: "List Products",
      description: "Return all products from catalog",
      inputSchema: {
        category: z.string().optional().describe("Optional category filter")
      }
    }, async ({ category }) => {
        const db = await readProducts();
        const items = category ? db.products.filter((p) => p.category === category): db.products;

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(items, null, 2)
                }
            ]
        }
    });

    server.registerTool(
      "get_product_by_id",
      {
        title: "Get Product By ID",
        description: "Fetch a single product with a 14-digit id",
        inputSchema: {
          id: z.string().min(1).describe("14-digit product ID")
        }
      },  
      async ({ id }) => { 
        const db = await readProducts();
        const product = db.products.find((p) => p.id === id)

        if(!product) {
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `No product found for id ${id}`
                    }
                ]
            }
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(product, null, 2),
            },
          ],
        };
      },
    );

    server.registerTool(
      "update_product",
      {
        title: "Update Product",
        description: "Update mutable product fields (title, price)",
        inputSchema: {
          id: z.string().min(1).describe("14-digit product ID"),
          updates: z.object({
            title: z.string().optional(),
            price: z.number().optional(),
          })
        },
      },
      async ({ id, updates }) => {
        if(!user || user.role !== 'admin') {
            return {
              isError: true,
              content: [
                {
                  type: "text",
                  text: `Cannot able to update for this current user session.`,
                },
              ],
            };
        }
        const db = await readProducts();
        const product = db.products.find((p) => p.id === id);

        if (!product) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: `No product found for id ${id}`,
              },
            ],
          };
        }

        const updatedProducts = db.products.map((product) => product.id === id ? {...product, ...updates}: product)
        await writeFile(
          DB_PATH,
          JSON.stringify({ products: updatedProducts }, null, 2),
        );
        return {
          content: [
            {
              type: "text",
              text: "Product is updated with id " + id,
            },
          ],
        };
      },
    );

    server.registerResource(
      "product-catalog",
      "products://catalog",
      {
        title: "Product Catalog",
        description: "Current product catalog data",
        mimeType: "application/json",
      },
      async (uri) => {
        const db = await readProducts();

        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "application/json",
              text: JSON.stringify(db, null, 2),
            },
          ],
        };
      },
    );

    server.registerPrompt(
      "product_catalog_assistant",
      {
        title: "Product Catalog Assistant",
        description: "Answer questions using the current product catalog",
        argsSchema: {
          question: z.string().optional().describe("Question about the product catalog"),
        },
      },
      async ({ question }) => {
        const db = await readProducts();

        return {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: [
                  "Answer the following question using only the current product catalog data. Be accurate about product details, prices, and stock.",
                  question ? `Question: ${question}` : "Summarize the current product catalog.",
                  `Current catalog:\n${JSON.stringify(db, null, 2)}`,
                ].join("\n\n"),
              },
            },
          ],
        };
      },
    );

    return server;

}




