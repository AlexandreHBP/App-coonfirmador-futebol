/// <reference types="vitest/config" />
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // RISCO (DNS rebinding): `true` desliga a checagem do header Host, então qualquer página
    // aberta no navegador pode alcançar o dev server e o proxy /api. Aceito SOMENTE no dev
    // (acessado por domínio externo do ambiente); nunca replicar em preview/produção.
    allowedHosts: true,
    proxy: { "/api": "http://localhost:3000" },
  },
  preview: {
    // Lista explícita via VITE_ALLOWED_HOSTS (separada por vírgula); sem valor = só localhost.
    allowedHosts: (process.env.VITE_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean),
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
  },
});
