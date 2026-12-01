# Hello World (NestJS + React)

- Backend: NestJS em http://localhost:3000 (`/api/health`, `/api/v1/hello`, docs em `/api/docs`)
- Frontend: React + Vite em http://localhost:5173 (proxy `/api` -> backend)

Rodar: `devmode start` e `devmode health`. Testes: `devmode run backend-test` / `devmode run frontend-test`.
Config do devmode: `.devmode/devmode.json` (copiar para `/tmp/.devmode/devmode.json`).
