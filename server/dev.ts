import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer as createExpressServer } from "./index";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
const envPath = path.resolve(__dirname, "..", ".env");
dotenv.config({ path: envPath });

async function startDevServer() {
  try {
    console.log("🚀 Starting development server...");

    // Create Express app with all API routes
    console.log("Creating Express server with routes...");
    const expressApp = await createExpressServer();
    console.log("✓ Express server created");

    // Create Vite server
    console.log("Creating Vite server...");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
    });
    console.log("✓ Vite server created");

    // Use Vite as middleware for frontend
    console.log("Mounting Vite middleware...");
    expressApp.use(vite.middlewares);
    console.log("✓ Vite middleware mounted");

    const port = 5173;
    expressApp.listen(port, () => {
      console.log(
        `\n✨ Development server running at http://localhost:${port}`,
      );
      console.log(`   - Frontend: http://localhost:${port}`);
      console.log(`   - API: http://localhost:${port}/api\n`);
    });
  } catch (err) {
    console.error("Failed to start dev server:", err);
    process.exit(1);
  }
}

startDevServer();
