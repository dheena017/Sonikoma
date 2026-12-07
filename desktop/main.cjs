const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { pipeline } = require("node:stream");

const APP_NAME = "Sonikoma";
const BACKEND_START_TIMEOUT_MS = 120_000;
const BACKEND_ROUTES = [
  "/api",
  "/media",
  "/videos",
  "/training_data",
  "/docs",
  "/redoc",
  "/openapi.json",
  "/static",
];
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

let backendProcess;
let backendStderr = "";
let desktopServer;
let mainWindow;

function getResourcePath(...segments) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, ...segments);
  }
  return path.join(__dirname, "..", ...segments);
}

function getFrontendDirectory() {
  if (app.isPackaged) {
    return path.join(app.getAppPath(), "client", "dist");
  }
  return getResourcePath("client", "dist");
}

function getPythonCommand() {
  if (process.env.SONIKOMA_PYTHON) {
    return { command: process.env.SONIKOMA_PYTHON, args: [] };
  }

  const projectPython = getResourcePath(".venv", "Scripts", "python.exe");
  if (fs.existsSync(projectPython)) {
    return { command: projectPython, args: [] };
  }

  return { command: "python", args: [] };
}

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not reserve a local port for the app."));
        return;
      }

      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(address.port);
      });
    });
  });
}

function startBackend(backendPort, frontendPort) {
  const serverDirectory = getResourcePath("server");
  const entryPoint = path.join(serverDirectory, "main.py");
  if (!fs.existsSync(entryPoint)) {
    throw new Error(`Backend entry point not found: ${entryPoint}`);
  }

  const python = getPythonCommand();
  const userDataPath = app.getPath("userData");
  const pythonArgs = [...python.args, entryPoint];

  backendProcess = spawn(python.command, pythonArgs, {
    cwd: serverDirectory,
    windowsHide: true,
    env: {
      ...process.env,
      APP_URL: `http://127.0.0.1:${frontendPort}`,
      BACKEND_PORT: String(backendPort),
      FRONTEND_PORT: String(frontendPort),
      HOST: "127.0.0.1",
      NODE_ENV: "production",
      SONIKOMA_DATA_DIR: path.join(userDataPath, "data"),
      SONIKOMA_ENV_FILE: path.join(userDataPath, ".env"),
    },
    stdio: ["ignore", "ignore", "pipe"],
  });

  backendProcess.stderr.setEncoding("utf8");
  backendProcess.stderr.on("data", (chunk) => {
    backendStderr = `${backendStderr}${chunk}`.slice(-8000);
  });

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(
        new Error(
          `The local API did not become ready within ${
            BACKEND_START_TIMEOUT_MS / 1000
          } seconds.`
        )
      );
    }, BACKEND_START_TIMEOUT_MS);

    backendProcess.once("error", (error) => {
      clearTimeout(timeout);
      reject(
        new Error(
          `Could not start Python (${python.command}). Install the backend requirements or set SONIKOMA_PYTHON to your Python environment.\n${error.message}`
        )
      );
    });

    backendProcess.once("exit", (code) => {
      if (code !== null) {
        clearTimeout(timeout);
        reject(
          new Error(
            `The local API stopped during startup (exit code ${code}).\n${backendStderr.slice(
              -3000
            )}`
          )
        );
      }
    });

    const checkHealth = async () => {
      if (!backendProcess || backendProcess.exitCode !== null) {
        return;
      }

      try {
        const response = await fetch(
          `http://127.0.0.1:${backendPort}/api/v1/system/health`,
          { signal: AbortSignal.timeout(1500) }
        );
        if (response.ok) {
          clearTimeout(timeout);
          resolve();
          return;
        }
      } catch {
        // The API is still starting; try again until the startup timeout.
      }

      setTimeout(checkHealth, 500);
    };

    checkHealth();
  });
}

function isBackendRoute(pathname) {
  return BACKEND_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function proxyToBackend(request, response, backendPort) {
  const proxyRequest = http.request(
    {
      hostname: "127.0.0.1",
      port: backendPort,
      path: request.url,
      method: request.method,
      headers: {
        ...request.headers,
        host: `127.0.0.1:${backendPort}`,
        origin: `http://127.0.0.1:${backendPort}`,
      },
    },
    (proxyResponse) => {
      response.writeHead(
        proxyResponse.statusCode || 502,
        proxyResponse.headers
      );
      pipeline(proxyResponse, response, (error) => {
        if (error && !response.destroyed) {
          response.destroy(error);
        }
      });
    }
  );

  proxyRequest.on("error", (error) => {
    if (!response.headersSent) {
      response.writeHead(502, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          success: false,
          error: "Local API unavailable",
          message: error.message,
        })
      );
    } else {
      response.destroy(error);
    }
  });

  request.on("aborted", () => proxyRequest.destroy());
  pipeline(request, proxyRequest, (error) => {
    if (error && !proxyRequest.destroyed) {
      proxyRequest.destroy(error);
    }
  });
}

function serveFrontend(request, response, frontendDirectory, backendPort) {
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname
    );
  } catch {
    response.writeHead(400).end("Invalid request path");
    return;
  }

  if (isBackendRoute(pathname)) {
    proxyToBackend(request, response, backendPort);
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
    return;
  }

  const requestedPath = path.resolve(frontendDirectory, `.${pathname}`);
  const relativePath = path.relative(frontendDirectory, requestedPath);
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  const filePath =
    fs.existsSync(requestedPath) && fs.statSync(requestedPath).isFile()
      ? requestedPath
      : path.join(frontendDirectory, "index.html");

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(500).end("Unable to load the desktop application");
      return;
    }
    response.writeHead(200, {
      "Content-Type":
        MIME_TYPES[path.extname(filePath).toLowerCase()] ||
        "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  });
}

function startFrontendServer(frontendDirectory, backendPort) {
  if (!fs.existsSync(path.join(frontendDirectory, "index.html"))) {
    throw new Error(
      "The built website was not found. Run `npm run build:frontend` before starting the desktop app."
    );
  }

  return new Promise((resolve, reject) => {
    desktopServer = http.createServer((request, response) => {
      serveFrontend(request, response, frontendDirectory, backendPort);
    });
    desktopServer.once("error", reject);
    desktopServer.listen(0, "127.0.0.1", () => {
      const address = desktopServer.address();
      if (!address || typeof address === "string") {
        reject(new Error("Could not start the desktop web server."));
        return;
      }
      resolve(address.port);
    });
  });
}

function openWindow(url) {
  const appOrigin = new URL(url).origin;
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: APP_NAME,
    backgroundColor: "#0a0a0a",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    try {
      const target = new URL(targetUrl);
      if (target.origin === appOrigin) {
        return { action: "allow" };
      }
      if (target.protocol === "https:") {
        shell.openExternal(targetUrl);
      }
    } catch {
      // Reject malformed or unsupported navigation targets.
    }
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    try {
      if (new URL(targetUrl).origin === appOrigin) {
        return;
      }
    } catch {
      // Reject malformed navigation targets.
    }

    if (targetUrl !== url) {
      event.preventDefault();
      if (targetUrl.startsWith("https://")) {
        shell.openExternal(targetUrl);
      }
    }
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(url);
}

async function launchDesktopApp() {
  const backendPort = await reservePort();
  const actualFrontendPort = await startFrontendServer(
    getFrontendDirectory(),
    backendPort
  );
  await startBackend(backendPort, actualFrontendPort);
  openWindow(`http://127.0.0.1:${actualFrontendPort}`);
}

app.whenReady().then(async () => {
  try {
    await launchDesktopApp();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await dialog.showMessageBox({
      type: "error",
      title: `${APP_NAME} could not start`,
      message: "Sonikoma could not start its local backend.",
      detail:
        `${message}\n\nPrepare Python with the dependencies in server\\requirements.txt. ` +
        "You can set SONIKOMA_PYTHON to the full path of that environment's python.exe.",
      buttons: ["Exit"],
    });
    app.quit();
  }
});

app.on("before-quit", () => {
  if (desktopServer) {
    desktopServer.close();
  }
  if (backendProcess && backendProcess.exitCode === null) {
    backendProcess.kill();
  }
});

app.on("window-all-closed", () => {
  app.quit();
});
