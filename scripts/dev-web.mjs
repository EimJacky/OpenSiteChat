import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..");
const appDir = path.join(workspaceRoot, "apps", "web");
const nextBin = path.join(workspaceRoot, "node_modules", "next", "dist", "bin", "next");

const cleanEnv = {};
for (const [key, value] of Object.entries(process.env)) {
  const lower = key.toLowerCase();
  if (lower === "path" && key !== "Path") {
    continue;
  }
  cleanEnv[key] = value;
}

if (!cleanEnv.Path && process.env.PATH) {
  cleanEnv.Path = process.env.PATH;
}

const child = spawn(process.execPath, [nextBin, "dev"], {
  cwd: appDir,
  stdio: "inherit",
  env: cleanEnv
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

child.on("error", (error) => {
  console.error("[opensitechat] failed to start Next dev server", error);
  process.exit(1);
});
