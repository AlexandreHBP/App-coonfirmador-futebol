# devmode
Config em `/tmp/.devmode/devmode.json` (cópia versionada: `.devmode/devmode.json`). Serviços: `backend` (:3000, health `/api/health`), `frontend` (:5173, strictPort). Comandos sob demanda: `devmode run backend-test`, `devmode run frontend-test`.
Uso: `devmode start|status|health|restart <svc>|logs <svc> -n 100`. Não subir npm manualmente nem matar processos.
