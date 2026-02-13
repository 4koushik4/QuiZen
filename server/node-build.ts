import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "./index";
import * as express from "express";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
dotenv.config({ path: ".env" });

const port = process.env.PORT || 3000;
const distPath = path.join(__dirname, "../spa");

async function startServer() {
  console.log("Creating Express server...");
  const app = await createServer();
  console.log("Express server created successfully");

  const isProduction = process.env.NODE_ENV === "production";

  if (isProduction) {
    // In production, serve static files
    console.log("Adding static file middleware (production)...");
    app.use(express.static(distPath));

    // Handle React Router - serve index.html for all non-API routes
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/health")) {
        return res.status(404).json({ error: "API endpoint not found" });
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    // In development, don't serve static files
    // Vite dev server handles all frontend routes
    app.use((req, res) => {
      if (!req.path.startsWith("/api/")) {
        return res.status(404).json({
          error: "Use Vite dev server at http://localhost:5173 for frontend",
        });
      }
      res.status(404).json({ error: "API endpoint not found" });
    });
  }

  app.listen(port, () => {
    console.log(`🚀 API Server running on http://localhost:${port}`);
    console.log(`🔧 API endpoints: http://localhost:${port}/api`);
    if (!isProduction) {
      console.log(`📱 Frontend: http://localhost:5173`);
    }
  });

  // Graceful shutdown
  process.on("SIGTERM", () => {
    console.log("🛑 Received SIGTERM, shutting down gracefully");
    process.exit(0);
  });

  process.on("SIGINT", () => {
    console.log("🛑 Received SIGINT, shutting down gracefully");
    process.exit(0);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
