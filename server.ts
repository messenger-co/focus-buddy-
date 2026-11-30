import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { DiscussionHub } from "./server/discussionServer.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";
const BASE_PATH = "/focus-buddy-";

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));

  const discussionHub = new DiscussionHub();
  const apiRouter = discussionHub.createRouter();

  // Mount API routes at both root and Vite base path so client requests always resolve
  app.use("/api", apiRouter);
  app.use(`${BASE_PATH}/api`, apiRouter);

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
