/**
 * server.ts — Nitro / TanStack Start server entry
 *
 * Registers the PayHero callback webhook:
 *   POST /api/payhero/callback
 *
 * PayHero will POST here for every M-Pesa STK Push result.
 * Set PAYHERO_CALLBACK_URL=https://yourdomain.com/api/payhero/callback
 */

import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { getRouterManifest } from "@tanstack/react-start/router-manifest";
import { createRouter } from "./router";
import { handlePayheroCallback, type PayheroCallback } from "./lib/payhero.server";

export default createStartHandler({
  createRouter,
  getRouterManifest,
})(async (event) => {
  // ── PayHero inbound callback ──────────────────────────────────────────────
  if (
    event.method === "POST" &&
    event.path === "/api/payhero/callback"
  ) {
    try {
      const payload = (await readBody(event)) as PayheroCallback;
      const result = await handlePayheroCallback(payload);
      return new Response(JSON.stringify({ ok: true, result }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[PayHero callback]", err);
      return new Response(
        JSON.stringify({ ok: false, error: String(err) }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // ── Everything else → TanStack Start SSR ─────────────────────────────────
  return defaultStreamHandler(event);
});

/** Parse the raw JSON body from an H3 event. */
async function readBody(event: { node?: { req: { on: Function } }; request?: Request }): Promise<unknown> {
  // Nitro / H3 style
  if (event.node?.req) {
    return new Promise((resolve, reject) => {
      let body = "";
      event.node!.req.on("data", (chunk: Buffer) => {
        body += chunk.toString();
      });
      event.node!.req.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          reject(new Error("Invalid JSON in callback body"));
        }
      });
      event.node!.req.on("error", reject);
    });
  }
  // Fetch-API style
  if (event.request) {
    return event.request.json();
  }
  throw new Error("Cannot read request body");
}
