import { spawn } from "child_process";
import process from "process";

// Determine the correct command for the current OS
const isWindows = process.platform === "win32";

console.log("🚀 Starting development servers...");
console.log("   - Express API server on http://localhost:3000");
console.log("   - Vite frontend on http://localhost:5173");
console.log("");

// Start Express server
const expressProcess = spawn(
  isWindows ? "pnpm.cmd" : "pnpm",
  ["tsx", "server/node-build.ts"],
  {
    stdio: "inherit",
    shell: isWindows,
  },
);

// Give Express a moment to start, then start Vite
setTimeout(() => {
  const viteProcess = spawn(isWindows ? "pnpm.cmd" : "pnpm", ["exec", "vite"], {
    stdio: "inherit",
    shell: isWindows,
  });

  // Handle process termination
  process.on("SIGINT", () => {
    console.log("\n🛑 Shutting down servers...");
    expressProcess.kill();
    viteProcess.kill();
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    console.log("\n🛑 Shutting down servers...");
    expressProcess.kill();
    viteProcess.kill();
    process.exit(0);
  });
}, 1000);
