import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), "");

  const host = process.env.HOST ?? fileEnv.HOST ?? "127.0.0.1";
  const rawPort = process.env.PORT ?? fileEnv.PORT;
  const port = rawPort ? Number(rawPort) : 5173;
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const rawApiBaseUrl =
    process.env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    process.env.REACT_APP_API_BASE_URL ||
    fileEnv.VITE_API_BASE_URL ||
    fileEnv.API_BASE_URL ||
    fileEnv.REACT_APP_API_BASE_URL ||
    "http://127.0.0.1:8000";

  const apiBaseUrl = rawApiBaseUrl.replace(/\/+$/, "");

  return {
    plugins: [react()],
    server: {
      host,
      port,
      strictPort: true,
    },
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl),
    },
  };
});
