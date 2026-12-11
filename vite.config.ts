import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Connect, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * The theme scenes run in sandboxed frames (origin "null") and some load their pictures as WebGL textures,
 * which needs CORS. Allow it for /themes/ only, in dev and preview; vercel.json does the same in production.
 */
const themeFiles: Connect.NextHandleFunction = (req, res, next) => {
  if (req.url?.startsWith("/themes/")) res.setHeader("Access-Control-Allow-Origin", "*");
  next();
};
const themeCors: Plugin = {
  name: "theme-cors",
  configureServer: (server) => void server.middlewares.use(themeFiles),
  configurePreviewServer: (server) => void server.middlewares.use(themeFiles),
};

export default defineConfig({
  plugins: [themeCors, react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
