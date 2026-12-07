import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import fs from "fs";

export default defineConfig(({ mode, command }) => {
  const rootDir = import.meta.dirname;
  const env = loadEnv(mode, path.resolve(rootDir, ".."), "");

  const isProductionBuild =
    command === "build" ||
    mode === "production" ||
    (env.NODE_ENV || process.env.NODE_ENV) === "production";
  const isDevServer = command === "serve";
  const isCIOrBuild =
    process.env.CI !== undefined ||
    !isDevServer;

  const backendPortStr =
    process.env.BACKEND_PORT || env.BACKEND_PORT || process.env.PORT || "8006";
  const backendPort = backendPortStr ? parseInt(backendPortStr, 10) : 8006;
  if ((isNaN(backendPort) || backendPort <= 0) && isDevServer) {
    throw new Error(
      `Configuration Error: BACKEND_PORT/PORT must be a valid positive integer, got "${backendPortStr}"`
    );
  }

  const frontendPortStr =
    process.env.FRONTEND_PORT || env.FRONTEND_PORT || "5176";
  const frontendPort = frontendPortStr ? parseInt(frontendPortStr, 10) : 5176;
  if ((isNaN(frontendPort) || frontendPort <= 0) && isDevServer) {
    throw new Error(
      `Configuration Error: FRONTEND_PORT must be a valid positive integer, got "${frontendPortStr}"`
    );
  }

  const appUrl = process.env.APP_URL || env.APP_URL;
  if (!appUrl && isProductionBuild) {
    throw new Error(
      "Configuration Error: APP_URL environment variable is missing!\n" +
        "Please define APP_URL in your .env file."
    );
  }

  const backendTarget =
    backendPort > 0 ? `http://127.0.0.1:${backendPort}` : "";

  const formatViteLog = (
    level: "INFO" | "WARN" | "ERROR",
    moduleTag: string,
    message: string
  ) => {
    const timeStr = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const badges: Record<"INFO" | "WARN" | "ERROR", string> = {
      INFO: "\x1b[44m\x1b[97m\x1b[1m  INFO \x1b[0m",
      WARN: "\x1b[43m\x1b[30m\x1b[1m  WARN \x1b[0m",
      ERROR: "\x1b[41m\x1b[97m\x1b[1m ERROR \x1b[0m",
    };
    const tag = moduleTag.slice(0, 14).padEnd(14);
    return (
      `\x1b[90m[${timeStr}]\x1b[0m ` +
      `\x1b[96m[FRONTEND]\x1b[0m ` +
      `${badges[level]} ` +
      `\x1b[36m[${tag}]\x1b[0m ` +
      message
    );
  };

  const serverBootTime = Date.now();
  const isSupervisor = process.env.WORKSPACE_SUPERVISOR_ACTIVE === "1";
  let backendEverConnected = false;
  let startupWaitLogged = false;
  let lastProxyErrorTime = 0;

  const createProxyErrorHandler = (routeLabel: string) => (proxy: any) => {
    process.nextTick(() => {
      proxy.removeAllListeners("error");
      proxy.on("error", (err: any, req: any, res: any) => {
        const url = req?.url || "";
        const isQuietEndpoint =
          url.includes("system-logs") ||
          url.includes("system/logs") ||
          url.includes("health") ||
          url.includes("metrics");

        const isConnRefused =
          err?.code === "ECONNREFUSED" ||
          (err?.message && err.message.includes("ECONNREFUSED"));
        const now = Date.now();

        if (!isQuietEndpoint) {
          if (isConnRefused) {
            const inStartupGrace =
              isSupervisor &&
              !backendEverConnected &&
              now - serverBootTime < 45000;
            if (inStartupGrace) {
              if (!startupWaitLogged) {
                startupWaitLogged = true;
                console.log(
                  formatViteLog(
                    "INFO",
                    "VITE PROXY",
                    `Waiting for backend API (${backendTarget}) to finish starting...`
                  )
                );
              }
            } else if (now - lastProxyErrorTime > 15000) {
              lastProxyErrorTime = now;
              console.warn(
                formatViteLog(
                  "WARN",
                  "VITE PROXY",
                  `\x1b[33mBackend server (${backendTarget}) is offline — start FastAPI with 'npm run dev:server'.\x1b[0m`
                )
              );
            }
          } else {
            console.error(
              formatViteLog(
                "ERROR",
                "VITE PROXY",
                `${routeLabel} proxy error: ${err && err.message ? err.message : err}`
              )
            );
          }
        }

        if (res && !res.headersSent) {
          const isHealth = url.includes("health");
          const statusCode = isConnRefused ? 503 : 502;
          res.writeHead(statusCode, {
            "Content-Type": "application/json",
            "X-Proxy-Offline": isConnRefused ? "1" : "0",
          });
          res.end(
            JSON.stringify({
              success: false,
              error: isConnRefused ? "Backend Offline" : "Proxy Error",
              message: isConnRefused
                ? `Python backend engine is not running on ${backendTarget}.`
                : err && err.message
                ? err.message
                : String(err),
              hint: isConnRefused
                ? "Run 'npm run dev' or 'npm run dev:server' to start the backend engine."
                : undefined,
              ...(isHealth ? { status: "offline", backend: false } : {}),
            })
          );
        }
      });
    });
  };

  return {
    envPrefix: ["VITE_"],
    root: rootDir,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "api-dev-logger",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url || "";

            if (url === "/favicon.ico" || url === "/favicon.svg") {
              const filePath = path.resolve(rootDir, "public", url.slice(1));
              if (fs.existsSync(filePath)) {
                res.writeHead(200, {
                  "Content-Type": url.endsWith(".svg")
                    ? "image/svg+xml"
                    : "image/x-icon",
                });
                res.end(fs.readFileSync(filePath));
                return;
              }
            }

            const startTime = Date.now();
            res.on("finish", () => {
              const reqUrl = req.url || "";
              // Suppress proxy-offline 503 responses while backend is offline/booting
              if (res.getHeader("X-Proxy-Offline") === "1") return;
              if (res.statusCode < 500) {
                backendEverConnected = true;
              }
              // Only log mutating or non-noisy API calls to prevent terminal flooding
              if (
                !reqUrl.startsWith("/api/") ||
                reqUrl.includes("system-logs") ||
                reqUrl.includes("system/logs") ||
                reqUrl.includes("health") ||
                reqUrl.includes("metrics") ||
                reqUrl.includes("system/status") ||
                reqUrl.includes("auth/me")
              )
                return;

              const duration = Date.now() - startTime;
              let statusColor = "\x1b[32m";
              let logLevel: "INFO" | "WARN" | "ERROR" = "INFO";
              if (res.statusCode >= 500) {
                statusColor = "\x1b[31m";
                logLevel = "ERROR";
              } else if (res.statusCode >= 400) {
                statusColor = "\x1b[33m";
                logLevel = "WARN";
              } else if (res.statusCode >= 300) {
                statusColor = "\x1b[36m";
              }

              const methodColors: Record<string, string> = {
                GET: "\x1b[32m",
                POST: "\x1b[33m",
                PUT: "\x1b[34m",
                PATCH: "\x1b[35m",
                DELETE: "\x1b[31m",
              };
              const methodColor = methodColors[req.method || ""] || "\x1b[37m";

              console.log(
                formatViteLog(
                  logLevel,
                  "VITE API",
                  `${methodColor}${req.method || "GET"}\x1b[0m ` +
                    `\x1b[36m${reqUrl}\x1b[0m ` +
                    `${statusColor}${res.statusCode}\x1b[0m ` +
                    `\x1b[90m(${duration}ms)\x1b[0m`
                )
              );
            });
            next();
          });
        },
      },
      // ── HMR File-Change Logger ────────────────────────────────────────────
      {
        name: "hmr-file-change-logger",
        handleHotUpdate({ file }) {
          if (
            file.endsWith(".tsbuildinfo") ||
            file.includes(".git") ||
            file.includes("dist")
          ) {
            return [];
          }

          const normFile = file.replace(/\\/g, "/");
          const normSrc = path.resolve(rootDir, "src").replace(/\\/g, "/") + "/";
          const relativePath = normFile.startsWith(normSrc)
            ? `src/${normFile.slice(normSrc.length)}`
            : path.relative(rootDir, file).replace(/\\/g, "/");

          console.log(
            formatViteLog(
              "INFO",
              "VITE HMR",
              `\x1b[32mUpdated\x1b[0m \x1b[36m${relativePath}\x1b[0m`
            )
          );

          // Forward to in-app system-logs only when backend is already reachable
          if (backendTarget && backendEverConnected) {
            const logMsg = `[Vite HMR] Updated ${relativePath}`;
            fetch(`${backendTarget}/api/v1/system/logs`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ message: logMsg, level: "info" }),
            }).catch(() => {});
          }
        },
      },
    ],
    resolve: {
      alias: {
        "@": path.resolve(rootDir, "src"),
      },
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "zustand",
        "lucide-react",
        "date-fns",
        "jszip",
        "file-saver",
      ],
    },
    build: {
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (
                id.includes("/react/") ||
                id.includes("/react-dom/") ||
                id.includes("/scheduler/")
              ) {
                return "vendor-react-core";
              }
              if (id.includes("lucide-react")) {
                return "vendor-icons";
              }
            }
          },
        },
      },
    },
    server: {
      host: true,
      port: frontendPort > 0 ? frontendPort : 5176,
      strictPort: true,
      hmr:
        process.env.DISABLE_HMR !== "true"
          ? {
              overlay: true,
            }
          : false,
      watch:
        process.env.DISABLE_HMR === "true"
          ? null
          : {
              ignored: [
                "**/server/**",
                "**/scripts/**",
                "**/data/**",
                "**/*.db*",
                "**/dist/**",
                "**/node_modules/**",
                "**/.tsbuildinfo",
                "**/.git/**",
              ],
            },
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: false,
          proxyTimeout: 0,
          timeout: 0,
          configure: createProxyErrorHandler("/api"),
        },
        "/media": {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: false,
          proxyTimeout: 0,
          timeout: 0,
          configure: createProxyErrorHandler("/media"),
        },
        "/videos": {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: false,
          proxyTimeout: 0,
          timeout: 0,
          configure: createProxyErrorHandler("/videos"),
        },
        "/training_data": {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: false,
          proxyTimeout: 0,
          timeout: 0,
          configure: createProxyErrorHandler("/training_data"),
        },
      },
    },
  };
});
