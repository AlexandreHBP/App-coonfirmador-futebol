# Consumo de API
Sempre caminhos relativos via `src/services/api.ts` (prefixa `/api`; erro vira `ApiError`). Um service por recurso, ex.: `helloService.getHello = () => api.get<HelloResponse>('/v1/hello')`. Tipos em `src/types/`. Páginas tratam loading/sucesso/erro. Nunca URL absoluta (sem CORS).
