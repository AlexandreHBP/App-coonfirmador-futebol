# Feature Review Report - App de Confirmação de Futebol (re-revisão pós-correções)

## Executive Summary

- **Data**: 2026-12-01
- **Tarefa**: `./todo/feature-app-confirmacao-futebol.md` (seção "Decisões do usuário" prevalece) + `./todo/architecture-app-confirmacao-futebol.md`
- **Método**: chamadas reais à API (backend :3000, frontend :5173 respondendo 200, `/api/health` = db up, redis up), `jest` do backend (52 suites / 185 testes passando) e `tsc --noEmit` do frontend sem erros.
- **Completude**: ✅
- **Veredito**: **COMPLETE** (0 críticos, 0 altos, 1 médio de configuração local, 1 baixo)

---

## Regressões das correções de segurança (nenhuma encontrada)

| Mudança | Resultado na API real |
|---|---|
| Link pessoal recusado para conta existente | `POST /groups/15/members` com telefone de conta verificada e com telefone de conta já existente não verificada: 201, `token:null`, `url:null`, `hasPersonalLink:false`. Sem link emitido, o membro é adicionado sem poder de sequestro. Telefone novo: link emitido e `POST /auth/link` troca por sessão de escopo `group` (OK) |
| OTP só com `OTP_CHANNEL=console` em dev | `.env` local tem `console` e `NODE_ENV=development`: `devCode` devolvido e `otp/verify` cria conta e emite JWT `full`. `.env.example` vem com `none` e `production` |
| Logout / refresh | `POST /auth/refresh` devolve novo token. `POST /auth/logout` devolve 204 e `GET /auth/me` com o token antigo devolve 401 (revogação por `token_version`) |
| Expiração de convites/links | Migration `AddExpirationToInvitesAndLinks` presente. Convite gerado e usado normalmente (preview 200, quick-join 201) |
| `forbidNonWhitelisted` (strict) | Campos inesperados dão 400 com mensagem clara (ex.: `/groups/join` rejeita `name` e `phone`) |
| Lembrete reordenado | Jogo criado com `reminderAt` calculado a partir do padrão do grupo (180 min antes). Com prazo ≤ lembrete, `reminderAt:null` |
| Transações | Suites de use-cases passam. Cancelar, alterar horário e confirmar (com/sem goleiro) mantêm totais consistentes |

---

## Requisitos verificados (API real)

- ✅ **RF01** Admin cria jogo (`scheduledAt`, `location`, `responseDeadlineAt`), altera horário (PATCH), gera convite, adiciona jogador por telefone, vê lista completa de confirmações e altera confirmação de outro jogador (inclusive após o prazo).
- ✅ **RF02** Jogador confirma `going` com `guestsCount` 2: totais `confirmed:1, guests:2, totalPresent:3` na hora.
- ✅ **RF03** `PUT /goalkeepers/1`: `goalkeeperSlots[0].user = Maria`, `votes.goalkeeper1` preenchido, slot 2 livre. Existe `DELETE` para liberar.
- ✅ **RF04** Resumo com `confirmed, fieldPlayers, goalkeepers, guests, totalPresent, notGoing, pending` e `votes` por opção (going, goalkeeper1, goalkeeper2, notGoing).
- ✅ **RF05** Jogador (sessão de convite) recebe 403 "Apenas administradores do grupo" em: criar jogo, editar jogo, adicionar membro, gerar convite, alterar confirmação de outro. Negado no backend.
- ✅ **Multi-grupo** Usuário A2 é admin do "Grupo Dois", entrou em "Racha Review" como jogador via `POST /groups/join` (código) e é jogador em outro grupo. `GET /groups` lista os 3 com `myRole` por grupo. Usuário fora do grupo recebe 404 em `/groups/14/matches/current`. Isolamento OK.
- ✅ **Entrada por link de convite** `GET /invites/:code` (público) e `POST /invites/:code/quick-join` (nome + telefone) emitem sessão `group` sem senha.
- ✅ **Entrada por telefone** `otp/request` e `otp/verify` com criação de conta.
- ✅ **Link pessoal** emitido para telefone novo e trocado em `/auth/link`.
- ✅ **Prazo** Antes do prazo o jogador altera. Depois, jogador recebe 409 "Prazo para alterar a resposta encerrado. Fale com o administrador" e o admin consegue alterar.
- ✅ **Jogos não recorrentes, ativo + histórico** Segundo jogo ativo no mesmo grupo devolve 409. Após cancelar, o jogo aparece em `GET /matches` com `status:cancelled`. Existem `finish` e `cancel`.
- ✅ **Aviso de mudança de horário** Após PATCH, Maria recebeu a notificação `match_time_changed` ("de 02/12 às 01:18 para 03/12 às 01:18"). Também há `match_cancelled`.
- ✅ **Lembrete** Há `reminderAt` por jogo, scheduler/processor e canal atrás de interface em `modules/notifications` (`channels`, `schedulers`, `processors`). O disparo em si não foi aguardado neste teste (depende de relógio), é coberto pelos testes unitários.
- ✅ **Sem limite de vagas** Nenhum limite no código nem na API.
- ✅ **Frontend** Vite responde 200, páginas de auth, grupos, convites, jogo, admin, notificações e perfil existem, `tsc` limpo.

---

## Incompatibilidades

### 🔴 Crítico (0) / 🟡 Alto (0)

### 🟠 Médio (1)

#### 1. `backend/.env` local com `JWT_EXPIRATION=30d` em vez de 3d
- **Esperado**: a correção declarada coloca o JWT em 3 dias. O padrão do código (`auth.module.ts`) e o `.env.example` estão em `3d`.
- **Encontrado**: o `.env` local (ignorado pelo git) tem `30d`. O token emitido pela API em execução tem `exp-iat = 30 dias`. A arquitetura (linha 77) ainda cita `30d`, ou seja, o documento de arquitetura também está defasado.
- **Ação**: ajustar `JWT_EXPIRATION=3d` no `.env` local, reiniciar o backend e atualizar o texto da arquitetura. Não afeta a completude funcional, só a política de sessão.

### 🔵 Baixo (1)

#### 1. Pequena fricção de contrato
- `POST /groups/join` não aceita `name`/`phone`, e `quick-join` exige `phone`. Funciona e está coerente com o modelo, mas o DTO de criação de jogo usa `scheduledAt`/`responseDeadlineAt` (nomes diferentes dos usados no texto da tarefa). Apenas conferir a documentação Swagger.

---

## Métricas

- **Requisitos verificados**: 18, implementados: 18, parciais: 0, ausentes: 0
- **Taxa de completude**: 100% (1 desvio de configuração local, médio)
- **Regressões**: nenhuma em RF01-RF05, multi-grupo, entrada por link/telefone, prazo e avisos

## Validações técnicas

- Banco: validado indiretamente pela API (grupos, membros, jogos, confirmações, notificações persistidos). MCP postgres não conectou.
- Redis: `/api/health` retorna `redis: up`. Chaves não inspecionadas.
- Dados de teste criados no banco de desenvolvimento (grupos 14 e 15, usuários +551195005xxxx, +5511933330001/2, +5511977770001).

## Conclusão

Nenhuma regressão após as correções de segurança e qualidade. Todos os requisitos RF01-RF05 e as decisões do usuário continuam implementados e funcionando na API real. O único desvio é a configuração local de `JWT_EXPIRATION=30d` (e o texto da arquitetura), recomendado corrigir. **Veredito: COMPLETE.**
