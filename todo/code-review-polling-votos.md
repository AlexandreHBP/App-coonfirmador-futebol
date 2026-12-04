# Code Review Report - Polling de votos (useMatchSummary) e vite.config.ts (re-revisão)

## Executive Summary
- **Data**: 2026-12-04
- **Arquivos**: useMatchSummary.ts, useMatchSummary.test.tsx, match.service.ts, match.service.test.ts, CurrentMatchPage.tsx, GroupAdminPage.tsx, vite.config.ts
- **Verificação executada**: `tsc --noEmit` sem erros. `eslint` com 0 erros e 3 warnings antigos de react-refresh, fora do escopo. `vitest` com 34 de 34 passando (14 do hook, 3 do `getCurrentIfChanged`).
- **Regras consultadas**: `frontend/rules/how-to-consume-api-frontend.md`, `typescript-patterns-standards.md`, `frontend-technology-stack.md`
- **Verdict**: **APPROVED WITH REMARKS**. Não há critical, e o High anterior foi resolvido. Há 1 problema Medium novo (retomada indevida por visibilidade após parada) e itens Low.

Postgres/Redis não se aplicam (só frontend).

## Verificação das correções (no código)

| Item do relatório anterior | Situação | Evidência |
|---|---|---|
| Critical: StrictMode/troca de grupo | Corrigido | O estado é local a cada execução do efeito (objeto `run`: `active`, `delay`, `etag`, `timer`, `ctrl`). O cleanup faz `run.active=false`, `clearTimer` e `ctrl.abort()`. O efeito limpa `summary`/`error` e põe `loading=true` ao iniciar. Há teste com `<StrictMode>` e com troca de `groupId`. |
| Abort sem erro | Corrigido | O `catch` retorna se `!run.active \|\| ctrl.signal.aborted \|\| axios.isCancel(err)`, sem mexer em `delay`/`error`. O `finally` só zera `loading` quando não foi abortado. |
| Descarte de resposta obsoleta/otimista | Corrigido | O contador `mutation` é capturado em `startedAt`. É incrementado por `setSummary` e ao entrar em `paused`. Resposta de poll obsoleto é descartada e o `etag` é zerado. Testes: otimista, `paused` true e depois false, e resposta tardia do grupo anterior. |
| `refetch` cancelando busca em voo | Corrigido | `refetch` zera o `etag` e o `stopped` e chama `cycle(true)`, que aborta a busca em voo. O teste confere `stale.aborted`, `If-None-Match` nulo e o dado novo. |
| Parada em 401/403/404 | Parcial | O loop de timers para (testado para 401 e 404). Mas veja o Medium 1: o evento de visibilidade ainda dispara uma busca. |
| Jitter | Implementado | `0.9 + Math.random()*0.2` só no backoff, limitado a `POLL_MAX_MS`. O teste fixa `Math.random=0.5` (fator 1), então o jitter não é exercitado (Low). |
| Testes StrictMode e troca de groupId | Presentes e adequados | O mock lança `CanceledError` quando `signal.aborted`. Confere `error===""`, `loading===false` e cadência de 2s. |
| `getCurrentIfChanged` testado | Sim (3 testes) | 200 com ETag e `If-None-Match`, `validateStatus(304/500)`, 304 mantém o etag, sem ETag. |
| Asserções frouxas | Corrigido | O teste de 304 confere `If-None-Match` e a identidade do `summary`. `toBe(2)` exato no ciclo de `paused`. `document.hidden` restaurado no `afterEach`. |
| Medium: ref no render, `as` | Corrigido | `pausedRef` é atualizado em `useEffect`. Usa `axios.isAxiosError` e `typeof header === "string"`. A URL foi extraída em `currentUrl`. |

## Violations

### CRITICAL (0)
Nenhum.

### HIGH (0)
Nenhum.

### MEDIUM (2)

#### 1. Mudança de visibilidade dispara busca mesmo após parada por 401/403/404
- **Arquivo**: `frontend/src/hooks/useMatchSummary.ts:100-104, 122-125` (`fetchOnce` não checa `run.stopped`).
- **Problema**: `onVisibility` chama `cycle()` quando `document.hidden` é false, e `fetchOnce` só verifica `active`, `ctrl` e `paused`. Depois de um 401/403/404, cada volta à aba faz uma requisição. O comentário do hook promete que a retomada só ocorre ao remontar, ao trocar de grupo ou com `refetch()`. Se essa busca tiver sucesso, `stopped` continua true, então ela atualiza o dado uma vez e o polling não retoma. O teste de 401 e o de 404 não cobrem esse caminho.
- **Solução**: em `onVisibility`, fazer `if (run.stopped) return;` (ou checar `run.stopped` em `fetchOnce` quando `!force`). Adicionar teste: 404, depois `setHidden(true)` e `setHidden(false)`, e verificar que não há nova chamada.

#### 2. ETag depende de confirmação no backend e no CORS (herdado, não resolvido)
- **Arquivo**: `backend/src/main.ts:14` (`enableCors`), sem `exposedHeaders`.
- **Problema**: não há emissão explícita de ETag no `backend/src`. O Express gera ETag fraco por padrão em `res.json`, mas isso não foi verificado em execução. Em origem cruzada (`VITE_API_URL`), `ETag` precisa estar em `Access-Control-Expose-Headers`. Sem isso o cliente lê `etag=null`, nunca envia `If-None-Match` e baixa o payload completo a cada 2s. Não quebra nada (degrada com elegância) e o proxy `/api` do dev é same-origin. Fica fora do escopo do frontend, mas deve ser validado antes da produção.
- **Solução**: confirmar com `curl -i` o header `ETag` e a resposta 304 em `/v1/groups/:id/matches/current`. Se houver CORS cruzado, adicionar `exposedHeaders: ["ETag"]`.

### LOW (3)
- `useMatchSummary.test.tsx`: `Math.random` fixo em 0.5 faz o fator de jitter valer 1. Nenhum teste prova que o intervalo varia, nem o limite superior de 10s com jitter. Sugestão: testar com `random` 0 e 1.
- `useMatchSummary.test.tsx`, teste de unmount: `expect(signal).toBeDefined()` é uma asserção sem valor. Remover.
- Não há teste de `refetch()` retomando o polling depois de um 404/401 (o código em `run.refetch` faz `stopped=false`, mas não está coberto) nem de `refetch` durante `paused`.

## vite.config.ts - allowedHosts
- `server.allowedHosts: true` foi mantido. Agora há comentário explícito sobre o risco de DNS rebinding e o escopo "só dev". Em `preview` há lista explícita via `VITE_ALLOWED_HOSTS`, vazia por padrão.
- A opção não entra no bundle de `vite build`. Não bloqueia. Continua sendo a opção menos restritiva (combinada com `host: true` e proxy `/api`). Preferível uma lista explícita para o domínio do ambiente quando ele estiver estável. Risco aceito e documentado.

## Positive Points
- Estado do polling isolado por execução do efeito, o que resolve o StrictMode e a troca de grupo pela raiz.
- Cancelamento tratado por tripla checagem (`active`, `signal.aborted`, `axios.isCancel`).
- Uma busca por vez, `setTimeout` encadeado, listeners e timers limpos no cleanup.
- Cobertura de testes boa: 14 do hook (incluindo StrictMode, troca de groupId, 401, 404, `paused`, `refetch`) e 3 do serviço.
- Tipos sem `any` nem casts; `tsc` e `eslint` limpos.

## Quality Metrics
- Total: 5 (Critical 0, High 0, Medium 2, Low 3)
- Arquivos com violações: 2 de 7 (`useMatchSummary.ts`, `useMatchSummary.test.tsx`); o ETag/CORS fica no backend.

## Conclusion
**APPROVED WITH REMARKS.** As correções do Critical e dos 3 Highs anteriores estão no código e passam em tsc, eslint e vitest (34 de 34). Recomendo corrigir o Medium 1 (não buscar por visibilidade depois de parar por 401/403/404, com teste) antes do merge. É uma mudança de uma linha. Antes da produção, valide ETag e 304 no backend, além do CORS.
