const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

// During build time, provide a default to allow prerendering
// At runtime, it will be loaded from .env.local
const env = {
  apiBaseUrl: (apiBaseUrl || "http://localhost:8080").replace(/\/+$/, ""),
} as const;

export { env };
