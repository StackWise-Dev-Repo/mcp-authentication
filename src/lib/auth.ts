import "dotenv/config";
import { mcp } from "@better-auth/mcp";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { jwt } from "better-auth/plugins";
import Database from "better-sqlite3";

const db = new Database("src/database/auth.db");

export const auth = betterAuth({
  disabledPaths: ["/token"],
  database: db as BetterAuthOptions["database"],
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        required: false,
      },
    },
  },
  plugins: [
    mcp({
      consentPage: "/auth/consent",
      loginPage: "/auth/consent",
      resource: process.env.BETTER_AUTH_URL + "/mcp",
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
    }),
    jwt({
      disableSettingJwtHeader: true,
      sessionCookieCache: true,
    }),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      strategy: "jwt",
    },
  },
});
