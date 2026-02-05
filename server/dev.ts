import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer as createExpressServer } from "./index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startDevServer() {
  console.log("🚀 Starting development server...");

  // Create Express app with all API routes
  const expressApp = await createExpressServer();

  // Create Vite server
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
    },
  });

  // Use Vite as middleware for frontend
  expressApp.use(vite.middlewares);

  // Fallback: serve index.html for all non-API routes
  expressApp.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      return next();
    }
    const indexPath = path.resolve(__dirname, "../index.html");
    res.sendFile(indexPath);
  });

  const port = 5173;
  expressApp.listen(port, () => {
    console.log(`✨ Development server running at http://localhost:${port}`);
    console.log(`   - Frontend: http://localhost:${port}`);
    console.log(`   - API: http://localhost:${port}/api`);
  });
}

startDevServer().catch((err) => {
  console.error("Failed to start dev server:", err);
  process.exit(1);
});
