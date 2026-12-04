import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { DiscussionHub } from "./server/discussionServer.ts";
import { createBuddyCoachRouter } from "./server/buddyCoachServer.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";
const BASE_PATH = "/focus-buddy-";

function resolveTrustedSupabaseOrigin(): string | null {
  const raw = (process.env.VITE_SUPABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      !parsed.hostname.endsWith(".supabase.co")
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function createSupabaseAiProxyRouter() {
  const router = express.Router();
  const upstreamOriginHeader = (
    process.env.SUPABASE_ALLOWED_ORIGIN || "https://messenger-co.github.io"
  ).trim();

  router.get("/ai/chat/health", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const supaOrigin = resolveTrustedSupabaseOrigin();
    if (!supaOrigin) {
      res.status(503).json({
        ready: false,
        message: "Chưa cấu hình máy chủ Supabase.",
      });
      return;
    }
    try {
      const upstream = await fetch(`${supaOrigin}/functions/v1/chat/health`, {
        method: "GET",
        headers: { Origin: upstreamOriginHeader },
        signal: AbortSignal.timeout(10_000),
      });
      const text = await upstream.text();
      res.status(upstream.status);
      res.setHeader(
        "Content-Type",
        upstream.headers.get("content-type") || "application/json; charset=utf-8",
      );
      res.send(text);
    } catch {
      res.status(502).json({
        ready: false,
        message: "Chưa kết nối được dịch vụ AI qua máy chủ Supabase.",
      });
    }
  });

  router.post("/ai/chat", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const supaOrigin = resolveTrustedSupabaseOrigin();
    if (!supaOrigin) {
      res.status(503).json({ error: "Chưa cấu hình máy chủ Supabase." });
      return;
    }
    const auth = req.header("authorization");
    if (!auth || !/^Bearer\s+\S+$/i.test(auth)) {
      res.status(401).json({ error: "Thiếu phiên xác thực để trò chuyện." });
      return;
    }
    const controller = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) controller.abort();
    });
    try {
      const upstream = await fetch(`${supaOrigin}/functions/v1/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: auth,
          Origin: upstreamOriginHeader,
        },
        body: JSON.stringify(req.body ?? {}),
        signal: controller.signal,
      });

      const retryAfter = upstream.headers.get("retry-after");
      if (retryAfter) res.setHeader("Retry-After", retryAfter);
      res.status(upstream.status);
      const contentType =
        upstream.headers.get("content-type") || "application/json; charset=utf-8";
      res.setHeader("Content-Type", contentType);
      if (contentType.includes("text/event-stream")) {
        res.setHeader("X-Accel-Buffering", "no");
      }

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && !res.writableEnded) {
            res.write(Buffer.from(value));
          }
        }
      } finally {
        reader.releaseLock();
        if (!res.writableEnded) res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).json({
          error: "Chưa kết nối được với trợ lý AI qua máy chủ. Bạn thử lại nhé.",
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  router.post("/ai/buddy", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const supaOrigin = resolveTrustedSupabaseOrigin();
    if (!supaOrigin) {
      res.status(503).json({ error: "Chưa cấu hình máy chủ Supabase." });
      return;
    }
    const auth = req.header("authorization");
    if (!auth || !/^Bearer\s+\S+$/i.test(auth)) {
      res.status(401).json({ error: "Thiếu phiên xác thực để hỏi Buddy." });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14_000);
    res.on("close", () => {
      if (!res.writableEnded) controller.abort();
    });
    try {
      const upstream = await fetch(`${supaOrigin}/functions/v1/chat/buddy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: auth,
          Origin: upstreamOriginHeader,
        },
        body: JSON.stringify(req.body ?? {}),
        signal: controller.signal,
      });
      const retryAfter = upstream.headers.get("retry-after");
      if (retryAfter) res.setHeader("Retry-After", retryAfter);
      const text = await upstream.text();
      res.status(upstream.status);
      res.setHeader(
        "Content-Type",
        upstream.headers.get("content-type") || "application/json; charset=utf-8",
      );
      res.send(text);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({
          error: "Chưa kết nối được với Buddy AI qua máy chủ.",
        });
      }
    } finally {
      clearTimeout(timer);
    }
  });

  return router;
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  const discussionHub = new DiscussionHub();
  const apiRouter = discussionHub.createRouter();
  const buddyCoachRouter = createBuddyCoachRouter();
  const aiProxyRouter = createSupabaseAiProxyRouter();

  // Mount API routes at both root and Vite base path so client requests always resolve.
  // Buddy Coach uses server-side BUDDY_GROQ_API directly when configured, falling back to Supabase proxy otherwise.
  app.use("/api", apiRouter);
  app.use("/api", buddyCoachRouter);
  app.use("/api", aiProxyRouter);
  app.use(`${BASE_PATH}/api`, apiRouter);
  app.use(`${BASE_PATH}/api`, buddyCoachRouter);
  app.use(`${BASE_PATH}/api`, aiProxyRouter);

  const server = http.createServer(app);
  discussionHub.attachWebSocket(server, [
    "/ws/discussion",
    `${BASE_PATH}/ws/discussion`,
  ]);

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });

    app.use((req, res, next) => {
      if (req.url === "/" || req.url === "") {
        res.redirect(302, `${BASE_PATH}/`);
        return;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(BASE_PATH, express.static(distDir, { index: "index.html" }));
    app.get("/", (_req, res) => {
      res.redirect(302, `${BASE_PATH}/`);
    });
    app.get(`${BASE_PATH}/{*path}`, (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Focus Buddy server listening on http://0.0.0.0:${PORT}${BASE_PATH}/`,
    );
  });
}

void startServer();
