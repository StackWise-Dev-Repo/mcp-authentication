import "dotenv/config";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { ProductsDataset } from "./types/product.types.js";
import { protectResource } from "./middleware/user.middleware.js";
import fs from "node:fs/promises";
import { createProductMCPServer } from "./mcp/server.mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp";
import { auth } from "./lib/auth.js";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { requestToResourceInput, verifyAccessTokenRequest } from "better-auth";
import Database from "better-sqlite3";

const sqlite = new Database("src/database/auth.db");

const app = express();

app.all("/api/auth/*splat", (req, res) => {
  req.url = req.originalUrl;
  return toNodeHandler(auth)(req, res);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: process.env.HOST,
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Mcp-Session-Id",
      "mcp-session-id",
    ],
    exposedHeaders: ["Mcp-Session-Id", "Set-Cookie"],
  }),
);

// BIND API ENDPOINT
app.use((req: Request, res: Response, next: NextFunction) => {
  if (
    !(
      req.path.startsWith("/.well-known") ||
      req.path.startsWith("/api") ||
      req.path.startsWith("/auth") ||
      req.path.startsWith("/mcp")
    )
  ) {
    return res.status(404).json({
      errorCode: "PATH_NOT_FOUND",
      error: "Do not find any path for this endpoint.",
    });
  }
  next();
});

app.get("/.well-known/oauth-protected-resource", (req, res) => {
  const baseUrl = process.env.BETTER_AUTH_URL!;
  res.json({
    resource: `${baseUrl}/mcp`,
    authorization_servers: [`${baseUrl}/api/auth`],
    scopes_supported: ["openid", "profile", "email", "offline_access"],
  });
});

app.all("/mcp", async (req, res) => {
  const baseUrl = process.env.BETTER_AUTH_URL!;

  try {
    const webReq = new Request(`${baseUrl}${req.originalUrl}`, {
      method: req.method,
      headers: req.headers as HeadersInit,
    });

    const payload = await verifyAccessTokenRequest(
      requestToResourceInput(webReq),
      {
        jwksUrl: `${baseUrl}/api/auth/jwks`,
        verifyOptions: {
          issuer: `${baseUrl}/api/auth`,
          audience: `${baseUrl}/mcp`,
          typ: "at+jwt",
          requiredClaims: ["azp"],
        },
      },
    );

    const dbUser = sqlite
      .prepare("SELECT id, email, role FROM user WHERE id = ?")
      .get(payload.sub) as
      | { id: string; email: string; role: string }
      | undefined;

    if (!dbUser) {
      return res.status(401).json({ error: "user_not_found" });
    }

    const server = createProductMCPServer(dbUser);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on("close", () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error: any) {
    console.error("MCP AUTH ERROR:", error);
    res.setHeader(
      "WWW-Authenticate",
      `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`,
    );
    return res.status(401).json({
      error: "unauthorized",
      details: error?.message,
    });
  }
});

app.post("/auth/login", async (req, res) => {
  if (!req.body) {
    return res.status(400).json({
      errorCode: "BAD_REQUEST",
      error: "No body found in request.",
    });
  }
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(422).json({
      errorCode: "CREDENTIALS_NOT_FOUND",
      error: "Missing email or password.",
    });
  }

  try {
    const headers = new Headers();
    if (req.headers.cookie) headers.set("cookie", req.headers.cookie);
    const result = await auth.api.signInEmail({
      body: { email, password },
      headers: headers,
      returnHeaders: true,
    });

    if (!(result || result?.response || result?.response.user)) {
      return res.status(400).json({
        errorCode: "USER_NOT_FOUND",
        error: `User not found for ${email}`,
      });
    }

    const setCookie = result.headers?.get("set-cookie");
    if (setCookie) {
      res.setHeader("Set-Cookie", setCookie);
    }

    res.status(200).json({
      success: true,
      error: null,
      data: {
        email: result.response.user.email,
        accessToken: result.response.token,
        user: result.response.user,
      },
    });
  } catch (error: any) {
    return res.status(400).json({
      errorCode: "USER_NOT_FOUND",
      error: `User not found for ${email}: ${error.message}`,
    });
  }
});

app.post("/auth/signup", async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
        role,
      },
      headers: req.headers as HeadersInit,
    });

    res.status(200).json({
      success: true,
      error: null,
      data: {
        token: result.token,
        user: result.user,
      },
    });
  } catch (error: any) {
    return res.status(400).json({
      errorCode: "USER_NOT_CREATED",
      error: "Error: " + error.message,
    });
  }
});

app.get("/auth/consent", async (req, res) => {
  const headers = new Headers();
  if (req.headers.cookie) headers.set("cookie", req.headers.cookie);
  const session = await auth.api.getSession({ headers });
  const isLoggedIn = Boolean(session);

  res.send(`
    <html>
      <body style="font-family:sans-serif; max-width:420px; margin:80px auto;">
        <h2>Connect Claude MCP</h2>

        ${
          !isLoggedIn
            ? `
          <form id="loginForm">
            <input id="email" placeholder="Email" required style="width:100%; padding:10px; margin:6px 0;" />
            <input id="password" type="password" placeholder="Password" required style="width:100%; padding:10px; margin:6px 0;" />
            <button type="submit" style="width:100%; padding:12px; background:black; color:white; cursor:pointer; margin-top:8px;">
              Login & Authorize Claude
            </button>
          </form>
        `
            : `
          <p>Signed in as <b>${session?.user?.email}</b></p>
          <button id="allowBtn" style="width:100%; padding:12px; background:black; color:white; cursor:pointer;">
            Allow & Connect Claude
          </button>
        `
        }

        <pre id="status" style="color:red; white-space:pre-wrap; margin-top:16px;"></pre>

        <script>
          const statusEl = document.getElementById('status');

          async function submitConsent() {
            statusEl.style.color = '#333';
            statusEl.textContent = 'Authorizing...';

            const response = await fetch('/api/auth/oauth2/consent', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                accept: true,
                oauth_query: window.location.search.slice(1)
              })
            });

            const data = await response.json().catch(() => ({}));
            const nextUrl = data.redirectURI || data.url || data.redirect_uri;

            if (nextUrl) {
              window.location.href = nextUrl;
            } else {
              statusEl.style.color = 'red';
              statusEl.textContent = JSON.stringify(data, null, 2);
            }
          }

          const loginForm = document.getElementById('loginForm');
          if (loginForm) {
            loginForm.onsubmit = async (e) => {
              e.preventDefault();
              const email = document.getElementById('email').value;
              const password = document.getElementById('password').value;

              const res = await fetch('/api/auth/sign-in/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ email, password })
              });

              if (res.ok) {
                await submitConsent();
              } else {
                statusEl.textContent = 'Invalid email or password.';
              }
            };
          }

          const allowBtn = document.getElementById('allowBtn');
          if (allowBtn) {
            allowBtn.onclick = submitConsent;
          }
        </script>
      </body>
    </html>
  `);
});

app.get("/api/products", async (req, res) => {
  const products = await import("./database/db.json", {
    with: {
      type: "json",
    },
  }).then((response) => response.default);

  res.status(200).json(products);
});

app.get("/api/products/:id", async (req, res) => {
  const { id } = req.params;
  if (!id) {
    res.status(400).json({
      errorCode: "REQUIRED_FIELD_NOT_PROVIDED",
      error: "Missing id in URL to fetch specific resource.",
    });
  }
  const database: ProductsDataset = await import("./database/db.json", {
    with: {
      type: "json",
    },
  }).then((response) => response.default);

  const productExists = database.products.find((product) => product.id === id);
  if (!productExists) {
    res.status(400).json({
      errorCode: "PRODUCT_NOT_FOUND",
      error: `No product found for id ${id}`,
    });
  }

  res.status(200).json({
    success: true,
    error: null,
    data: productExists,
  });
});

app.patch("/api/products/:id", protectResource, async (req, res) => {
  const { id } = req.params;
  if (!id) {
    res.status(400).json({
      errorCode: "REQUIRED_FIELD_NOT_PROVIDED",
      error: "Missing id in URL to fetch specific resource.",
    });
  }
  const database: ProductsDataset = await import("./database/db.json", {
    with: {
      type: "json",
    },
  }).then((response) => response.default);

  const productExists = database.products.find((product) => product.id === id);
  if (!productExists) {
    res.status(400).json({
      errorCode: "PRODUCT_NOT_FOUND",
      error: `No product found for id ${id}`,
    });
  }
  if (req.body.id) {
    res.status(400).json({
      errorCode: "BAD_REQUEST",
      error: `Remove id from body of the request`,
    });
  }

  const products = database.products.map((product) => {
    if (product.id === id) {
      return { ...product, ...req.body };
    }
    return product;
  });

  await fs.writeFile(
    "./src/database/db.json",
    JSON.stringify({ products: products }, null, 2),
  );
  res.status(200).json({
    success: true,
    error: null,
    data: "Data updated successfully.",
  });
});

// FOR ALL NOT AVAILABLE ENDPOINTS ON /api or /mcp
app.use((req: Request, res: Response) => {
  res.status(404).json({
    errorCode: "PATH_NOT_FOUND",
    error: "Endpoint not found.",
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on ${process.env.HOST_URL}`);
});
