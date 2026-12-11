/**
 * Strips query params, hash fragments, and trailing slashes so route guards match consistently.
 */
export function normalizeRoutePath(path?: string | null): string {
  if (!path) return "/";
  const clean = path.split("?")[0].split("#")[0].replace(/\/+$/, "");
  return clean || "/";
}

type RoutePattern = string | RegExp;

function matchesRoutePattern(path: string, pattern: RoutePattern): boolean {
  return typeof pattern === "string" ? path === pattern : pattern.test(path);
}

function matchesRoutePatterns(path: string, patterns: RoutePattern[]): boolean {
  return patterns.some((pattern) => matchesRoutePattern(path, pattern));
}

const PUBLIC_ROUTE_PATTERNS: RoutePattern[] = [
  "/",
  "/index.html",
  "/login",
  "/register",
  "/forgot-password",
  "/auth-success",
];

const GUEST_ACCESSIBLE_ROUTE_PATTERNS: RoutePattern[] = [
  "/scraper",
  "/chapter-scraper",
  "/auto-crop",
  "/editor",
  /^\/editor\/[^/]+\/[^/]+$/,
  "/scraper/editor",
  /^\/scraper\/editor\/series\/[^/]+\/chapters\/[^/]+$/,
  /^\/scraper\/[^/]+$/,
  "/creative-suite",
  /^\/creative-suite\/[^/]+/,
];

const KNOWN_ROUTE_PATTERNS: RoutePattern[] = [
  ...PUBLIC_ROUTE_PATTERNS,
  "/launcher",
  ...GUEST_ACCESSIBLE_ROUTE_PATTERNS,
  "/dashboard",
  "/projects",
  /^\/projects\/[^/]+$/,
  "/profile",
  "/settings",
  "/settings/account",
  "/notifications",
  "/creative-suite/audio-studio",
  "/creative-suite/text-studio",
];

export function isGuestAccessibleRoute(cleanPath: string): boolean {
  return matchesRoutePatterns(cleanPath, GUEST_ACCESSIBLE_ROUTE_PATTERNS);
}

/**
 * Validates whether an incoming path matches any registered app route.
 * Returns false for unknown / undefined URLs so the 404 page is rendered.
 */
export function isKnownRoute(path: string): boolean {
  if (!path) return true;
  const clean = normalizeRoutePath(path);
  return matchesRoutePatterns(clean, KNOWN_ROUTE_PATTERNS);
}
