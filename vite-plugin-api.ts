import type { Plugin } from "vite";
import type { Express } from "express";
import express from "express";
import { createServer as createExpressServer } from "./server/index";

let expressApp: Express;
let serverStarted = false;

async function initializeExpressServer() {
  if (serverStarted) return;
  serverStarted = true;

  expressApp = await createExpressServer();

  const port = 3000;
  expressApp.listen(port, () => {
    console.log(`🔧 API server running on http://localhost:${port}`);
  });
}

export default function apiPlugin(): Plugin {
  return {
    name: "vite-plugin-api",
    async configResolved() {
      // Start Express server when Vite config is resolved
      await initializeExpressServer();
    },
  };
}
