# Architecture Document - App de Confirmação de Futebol (multigrupo)

## Overview

- **Feature**: App de Confirmação de Futebol. Qualquer pessoa cria seu grupo (racha) e vira administradora dele. O admin convida jogadores (link de convite ou cadastro por telefone). Cada grupo tem jogos avulsos (sem recorrência), jogadores e confirmações isolados. Uma pessoa pode estar em vários grupos, como admin em uns e jogadora em outros. Lembretes e avisos de mudança de horário são obrigatórios.
- **Scope**: Full-stack (backend NestJS + frontend React/Vite) + reorganização do repositório para o devmode funcionar
- **Created**: 2026-12-01 (revisado com as "Decisões do usuário" do formulário)
- **Requirements file**: `./todo/feature-app-confirmacao-futebol.md`. Prevalece a seção **"Decisões do usuário"**:
  - entrada por link de convite **e** por telefone;
  - mais de 200 usuários, multigrupo;
  - sem limite de vagas;
  - prazo de resposta definido pelo admin;
  - jogos criados um a um;
  - avisos obrigatórios, com canal ainda indefinido.
- **Regras seguidas**: as dos arquétipos instalados, `backend/rules/` e `frontend/rules/` (hoje em `frontend/frontend/rules/`). As regras antigas de `./.rules/` (Hello World) **não** valem para esta feature.

---

## 0. Diagnóstico do estado atual e reorganização para o devmode (FAZER PRIMEIRO)

Sem este passo nenhum dos dois serviços sobe. **Não alterar `/tmp/.devmode/devmode.json`**: ele usa `workdir=/workspace/backend` e `/workspace/frontend`, roda `npm install` (prepare) e depois `npm run start:dev` / `npm run dev`. É o projeto que precisa se encaixar nisso. Para reiniciar, usar só `devmode restart <svc>`, `devmode health` e `devmode logs <svc> -n 100`. **Nunca `kill`, nunca `npm` manual.**

### 0.1 Backend — causa do `TS5083` e estado "dead"

O que foi encontrado:

- `/workspace/backend/tsconfig.build.json` **existe** (97 bytes, `extends ./tsconfig.json`, exclui `node_modules`, `test`, `dist`, `**/*spec.ts`). Ele não está faltando agora.
- `/tmp/backend.log` mostra o Hello World antigo rodando às 03:08 (`HealthModule`, `HelloModule`). Às 03:10 o arquétipo foi descompactado **por cima da pasta com o `nest start --watch` rodando**. O watcher leu `tsconfig.build.json` no meio da troca (`TS5083: Cannot read file ...`) e o processo morreu (03:15 `[DEAD]`). Foi um erro **passageiro da troca de arquivos durante o watch**, não falta de arquivo.
- A troca **apagou `backend/node_modules`** (0 entradas). O prepare do devmode (`npm install`) recria a pasta no restart.
- O arquétipo **não tem `GET /api/health`** (o Hello World tinha); o `AppController` responde em `GET /api`. O devmode em `/tmp` não faz health check (`health_check_type: null`), então isso não impede a subida. Mas `.devmode/devmode.json` (cópia versionada) e o `README.md` apontam para `/api/health` → criar o endpoint.
- `app.module.ts` usa `synchronize: false` e não roda migrations. Sem um passo de migration, as tabelas não existem.
- `POSTGRES_*` e `REDIS_HOST`/`REDIS_PORT` vêm do ambiente, e o processo do devmode os herda. As portas 5432 e 6379 respondem.
- `backend/.env` tem um `JWT_SECRET` de exemplo.

O que mudar no projeto (backend):

1. `tsconfig.build.json`: nada a fazer (só não quebrar ao adicionar `paths` no `tsconfig.json`).
2. `backend/package.json`: adicionar **`"prestart:dev": "npm run migration:run"`**. O npm roda `pre*` sozinho, então o comando do devmode (`npm run start:dev`) aplica as migrations pendentes antes do watch.
3. Criar o `HealthModule`: `GET /api/health`, `@Public()`, `VERSION_NEUTRAL`. Faz `SELECT 1` no Postgres e `PING` no Redis.
4. Remover o módulo `hello-world` (código, testes e o import no `AppModule`). Sobre a migration `1734364800000-CreateHelloWorldTable.ts`, rodar `npm run migration:show` antes:
   - se ela **nunca** rodou neste banco, apagar o arquivo;
   - se **já rodou**, mantê-la e criar `DropHelloWorldTable` (regra: nunca editar/apagar migration executada).
5. `test/app.e2e-spec.ts` (hoje espera `GET /` → "Hello World!") → testar `GET /api/health`.
6. `devmode restart backend` e depois `devmode health`.

### 0.2 Frontend — pasta aninhada e `__MACOSX`

O que foi encontrado:

- O zip foi extraído com a pasta raiz **dentro** de `frontend/`. O app real está em `/workspace/frontend/frontend/` (`package.json`, `vite.config.ts`, `src/`, `rules/`, `.env`, `.env.example`, `.gitignore`, `.DS_Store`). Em `/workspace/frontend/` só há `frontend/` e `__MACOSX/` (lixo do compactador do macOS, arquivos `._*`).
- O devmode mostra o frontend "running" com o Vite antigo, mas a pasta não tem mais `index.html`/`package.json`: `GET http://localhost:5173/` → **404**. Um restart hoje falharia.
- O app é o template **TailAdmin React** (`tailadmin-react`), com dezenas de páginas de demo e dependências pesadas. Ele não tem `axios`, alias `@/*`, proxy `/api` nem `vitest`.

O que mudar no projeto (frontend), nesta ordem:

1. Subir um nível todo o conteúdo de `/workspace/frontend/frontend/`, **incluindo dotfiles** (`.env`, `.env.example`, `.gitignore`), para `/workspace/frontend/`, e remover `/workspace/frontend/frontend/`, que fica vazia. Resultado: `/workspace/frontend/{package.json,vite.config.ts,index.html,src/,public/,rules/}`.
2. Apagar `/workspace/frontend/__MACOSX/` e todos os `.DS_Store`. No `.gitignore` da raiz, adicionar `__MACOSX/` e `.DS_Store`.
3. `vite.config.ts`: `server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:3000' } }` + alias `@` → `./src`. Em `tsconfig.app.json`: `baseUrl: "."` e `paths: { "@/*": ["./src/*"] }`.
4. `.env` e `.env.example`: `VITE_API_URL=/api` (relativo, passa pelo proxy, **sem versão**).
5. Dependências: `axios` e `dayjs`. Em dev: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` (o `frontend-test` da cópia versionada do devmode roda `npx vitest run`).
6. Enxugar o template: tirar as rotas de demo do `App.tsx` e apagar as páginas/componentes de demo e as dependências que só elas usam (fullcalendar, apexcharts, jvectormap, leaflet, maplibre, swiper, prismjs, react-dnd…). O `npm run build` (`tsc -b`) compila todo o `src`. Manter `index.css`, `components/ui` e `components/form` (primitivos), `icons/` e o que for reaproveitado.
7. `devmode restart frontend` e depois `devmode health`.

### 0.3 `site/` (Next.js) — fora do escopo

`site/rules/00-leia-me-primeiro.md` descreve um **esqueleto de landing page** (Next.js, porta 8080, foco em SEO/marketing). Ele não está no devmode, e o app de confirmação não depende dele. A regra `project-root-structure.md` não lista `site/` como pasta permitida na raiz.

**Decisão: não usar nesta versão.** Recomendação: não commitar (ou remover) até existir a demanda de uma landing page pública para divulgar o produto. Isso fica com o usuário.

### 0.4 Configuração e segredos

Em `backend/.env` (no git ignore da raiz) e, com valores de exemplo, em `backend/.env.example`:

| Variável | Valor / papel |
|---|---|
| `JWT_SECRET` | ≥ 32 caracteres aleatórios (`openssl rand -base64 48`) |
| `JWT_EXPIRATION` | `30d` |
| `FRONTEND_URL` | `http://localhost:5173` |
| `APP_PUBLIC_URL` | `http://localhost:5173` (base dos links) |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_DB` | conexão do Redis |
| `OTP_CHANNEL` | `console` |
| `NOTIFICATION_CHANNELS` | `in_app` |
| `INVITE_QUICK_JOIN` | `true` |
| `DEFAULT_DEADLINE_MINUTES` | `120` |
| `DEFAULT_REMINDER_MINUTES_BEFORE_DEADLINE` | `180` |

---

## Project Rule References

### Patterns to Follow

1. **Estrutura da raiz do monorepo**
   - Source: `backend/rules/project-root-structure.md` (e `frontend/rules/project-root-structure.md`)
   - Key points: código só em `backend/` e `frontend/`; raiz limpa; nada de `package.json`/`node_modules` na raiz.
   - How it applies: tirar o `frontend/frontend` aninhado, apagar `__MACOSX` e deixar `site/` fora.

2. **Setup do backend**
   - Source: `backend/rules/how-to-setup-backend.md`, `backend/rules/backend-technology-stack.md`
   - Key points: NestJS + TypeORM + PostgreSQL + Passport/JWT + bcrypt + class-validator + Swagger + dayjs; alias `@/*`; `ts-node` + `tsconfig-paths` para a CLI.
   - How it applies:
     - instalar `@nestjs/passport passport passport-jwt @nestjs/jwt bcrypt dayjs @nestjs/throttler helmet @nestjs/bull bull`;
     - instalar em dev `@types/passport-jwt @types/bcrypt @types/bull`;
     - `paths` no `tsconfig.json`;
     - opcional: tirar `sqlite3`/`better-sqlite3`, que não são usados e são nativos (deixam o `npm install` lento).

3. **Arquivo main**
   - Source: `backend/rules/how-main-file-works-backend.md`
   - Key points: prefixo `/api`; `VersioningType.URI` com `defaultVersion: '1'`; CORS com `FRONTEND_URL`; `ValidationPipe` global; `JwtAuthGuard` global; Swagger com `addBearerAuth(..., 'JWT-auth')`; `helmet`.
   - How it applies: completar o `main.ts` do arquétipo com os guards globais (`JwtAuthGuard` + `GroupRoleGuard`), `ClassSerializerInterceptor`, `helmet` e CORS restrito.

4. **Autenticação JWT**
   - Source: `backend/rules/how-authentication-works.md`
   - Key points: Passport `JwtStrategy`; guard global "seguro por padrão" com `@Public()`; a strategy confere em cada request se o usuário existe e está ativo; segredos com bcrypt (≥ 10 rounds); hashes com `@Exclude`; `JWT_SECRET`/`JWT_EXPIRATION`; rate limit no login; isolar dados por dono.
   - How it applies:
     - a **sessão segue a regra à risca**: JWT Bearer, `JwtStrategy`, guard global, `@Public`, `token_version` para revogação;
     - a **prova de identidade** troca senha por **código de verificação no celular (OTP)** e por **links aleatórios**. A própria regra diz "não use esta estrutura exata para mecanismos de token customizados"; aqui só a `LocalStrategy` (e-mail/senha) muda;
     - o código OTP é guardado com **bcrypt**, como manda a regra para segredos digitados pelo usuário.

5. **Estrutura de módulos**
   - Source: `backend/rules/backend-module-folder-structure.md`
   - Key points: `src/modules/<nome>/{entities,dto,use-cases,enums}`; `src/auth/` e `src/common/` especiais; `src/database/{entities,migrations}`; nomes em inglês, kebab-case.

6. **Use-cases**
   - Source: `backend/rules/how-to-create-use-case-backend.md`, `backend/rules/scalable-implementation-pattern-backend.md`
   - Key points: interfaces segregadas em `use-cases/interfaces.ts`; `*.usecase.ts`; transações; exceções do Nest; Strategy/Dependency Inversion para trocar implementações.
   - How it applies:
     - regras de negócio só em use-cases;
     - **canais de envio (OTP e avisos) atrás de interfaces** (Strategy + Dependency Inversion);
     - **divergência no arquétipo:** o `hello-world` usa `*.use-case.ts`/`XxxUseCaseImpl.execute()`. Prevalece a regra escrita (`*.usecase.ts`, classe `XxxUseCase`, um método nomeado por interface). O exemplo será removido.

7. **Entidades TypeORM**
   - Source: `backend/rules/how-to-create-typeorm-entity-backend.md`
   - Key points: `SuperEntity`; base com soft delete; `JunctionEntity` para chave composta; tabelas snake_case no plural; `@JoinColumn({ name })`; par `xxxId` + relação; enums string; `@Exclude`; índices nas FKs.
   - How it applies: o arquétipo traz `SuperEntity` e `SuperWithSoftDeleteEntity`. **Criar `src/database/entities/junction.entity.ts`** para `attendances`.

8. **Migrations**
   - Source: `backend/rules/how-to-create-migration-backend.md`, `backend/rules/migration-commands-packagejson-backend.md`, `backend/src/database/migrations/README.md`
   - Key points: SQL puro; `up`/`down` completos; uma mudança por migration; `{Date.now()}-VerbNounTable.ts`; `TIMESTAMPTZ`; FKs nomeadas com `ON DELETE`/`ON UPDATE`; **sem triggers/funções**; CHECK e índices parciais/funcionais permitidos.

9. **Validação**
   - Source: `backend/rules/how-to-use-data-validation-api-backend.md`
   - Key points: class-validator + `@Transform`/`@Type`; `@IsISO8601`; `@IsEnum`; `PartialType`.

10. **Swagger**
    - Source: `backend/rules/how-to-document-swagger-backend.md`
    - Key points: `@ApiTags`, `@ApiOperation`, `@ApiResponse` com DTO, `@ApiBearerAuth('JWT-auth')`, nunca expor campos sensíveis.

11. **Versionamento da API**
    - Source: `backend/rules/how-to-version-api-backend.md`
    - Key points: `/api/v1/...` declarado no controller; o frontend põe a versão em cada path do service.

12. **Datas**
    - Source: `backend/rules/how-to-handle-dates-backend-frontend.md`
    - Key points: UTC no banco e no backend (`timestamptz`, `dayjs.utc()`); `@IsISO8601`; o frontend converte para UTC antes de enviar e mostra em fuso local com dayjs `utc`/`timezone`, pt-br.
    - How it applies: `scheduled_at`, `response_deadline_at` e `reminder_at` em UTC. Exibição e edição **no fuso do grupo** (`groups.timezone`), uma adaptação justificada: o jogo é presencial e todos precisam ver a mesma hora local.

13. **Scheduler (Bull + Redis)**
    - Source: `backend/rules/how-to-use-scheduler-bull-redis-backend.md`
    - Key points:
      - `SchedulerModule` global em `src/common/scheduler/` (`BullModule.forRootAsync` com `REDIS_*`, `attempts: 3`, backoff exponencial);
      - decorator `@Cron` + `CronSchedulerRegistry` em `src/common/decorators/cron.decorator.ts`, com a fila `scheduler`, `DiscoveryModule` no `AppModule` e timezone explícito;
      - schedulers em `modules/<m>/schedulers/`, um por arquivo;
      - `jobId` único para idempotência;
      - logs;
      - Bull Board só em dev (autenticado em produção).
    - How it applies:
      - lembretes por **varredura a cada minuto** (`@Cron('* * * * *', { name: 'match-reminders-sweep', timezone: 'UTC' })`);
      - avisos de mudança de horário por **job imediato** numa fila `notifications`;
      - o Redis já está no ambiente (`REDIS_HOST`/`REDIS_PORT`, porta 6379 aberta).

14. **Redis**
    - Source: `backend/rules/how-to-use-redis-backend.md`
    - How it applies: base do Bull. Quando houver mais de uma instância, também é o storage do throttler (fase seguinte).

15. **Testes de use-cases**
    - Source: `backend/rules/how-to-test-use-cases-jest-backend.md`
    - Key points: mocks, AAA, fake timers, 100% nos use-cases.

16. **TypeScript**
    - Source: `backend/rules/typescript-patterns-standards.md`, `frontend/rules/typescript-patterns-standards.md`
    - Key points: sem `any`, `strict`, tipos explícitos.
    - How it applies: tipar `req.user`/`req.membership` (`@CurrentUser()`, `@CurrentMembership()`).

17. **Frontend: stack, setup e estrutura**
    - Source: `frontend/rules/frontend-technology-stack.md`, `frontend/rules/how-to-setup-frontend.md`, `frontend/rules/react-component-naming-pattern-frontend.md`
    - Key points: React + TS + Vite + Tailwind v4; Axios; React Router; Context API; mobile-first; sufixos `Page`/`Section`/`Form`/`Card`/`Modal`/`Layout`/`Route`/`Provider`/`use*`.
    - How it applies: manter `react-router` v7 (pacote unificado, mesma API do `react-router-dom`) e Tailwind v4 via PostCSS do template. O código novo vai em `contexts/` e `components/layouts/`, como diz a regra.

18. **Consumo de API**
    - Source: `frontend/rules/how-to-consume-api-frontend.md`
    - Key points: `services/api.ts` (Axios, `VITE_API_URL` sem versão, Bearer, 401 limpa o storage sem `window.location`); services por domínio; `getErrorMessage`.

19. **Rotas**
    - Source: `frontend/rules/how-routing-works-frontend.md`
    - Key points: `config/routes.config.tsx`; `PrivateRoute`; `<Outlet>`; lazy loading; 404.

20. **Componentes comuns**
    - Source: `frontend/rules/how-to-create-common-components-frontend.md`
    - Key points: `Button`, `Modal`, `Card`, `Input`, `Select`, `Spinner`, `Alert`, `Badge` em `components/common` com barrel.

21. **Pipeline de revisão**
    - Source: `backend/rules/agent-review-pipeline.md`
    - Key points: developer → feature-review → code-reviewer; relatórios em `./todo/`.

---

## Technical Design

### Visão de domínio

| Conceito (pt-BR) | Entidade / tabela | Observação |
|---|---|---|
| Pessoa | `User` / `users` | **Identidade = telefone celular** (único). `phone_verified_at` diz se a pessoa já provou o número por código |
| Código de verificação | `PhoneVerification` / `phone_verifications` | OTP de 6 dígitos, guardado com bcrypt, validade de 10 min, máximo de 5 tentativas |
| Grupo / racha | `Group` / `groups` | Criado por quem tem telefone verificado; o criador vira admin; tem fuso, link de convite e prazos padrão |
| Participação | `GroupMember` / `group_members` | Papel **por grupo** (`admin`/`player`); link pessoal (hash) + `link_version` |
| Jogo | `Match` / `matches` | Criado um a um pelo admin (sem recorrência); 1 jogo `scheduled` por grupo; prazo de resposta e horário do lembrete por jogo |
| Confirmação (+ goleiro) | `Attendance` / `attendances` | 1 resposta por (jogo, pessoa): `going`/`not_going`, avulsos 0..10, vaga de goleiro opcional (1|2). **Sem limite de vagas** |
| Aviso | `Notification` / `notifications` | Caixa de entrada no app (canal do v1); deduplicado por `dedupe_key` |

**Goleiros:** a vaga é a coluna `goalkeeper_slot` dentro da confirmação, e não uma tabela à parte. Motivos:

- cada pessoa tem uma única resposta;
- o goleiro conta uma vez no total;
- a disputa pela vaga é resolvida por um índice único parcial `(match_id, goalkeeper_slot)`.

**Totais (RF04):**

| Total | Fórmula |
|---|---|
| `confirmed` (vão jogar) | respostas `going`, goleiros incluídos |
| `goalkeepers` | `going` com `goalkeeper_slot` preenchido |
| `fieldPlayers` | `confirmed − goalkeepers` |
| `guests` | soma de `guests_count` |
| `totalPresent` | `confirmed + guests` |
| `notGoing` | respostas `not_going` |
| `pending` | membros ativos sem resposta |

Atende "Vou jogar → +1" e "2 avulsos → +3".

### Autenticação: link de convite + telefone (simples e seguro)

**Sessão:** um único mecanismo, **JWT Bearer**, seguindo `how-authentication-works.md`: `JwtStrategy`, `JwtAuthGuard` global, `@Public()` só nas rotas de entrada, `JWT_EXPIRATION=30d`. A `JwtStrategy` relê o usuário a cada request (ativo, não apagado, `token_version` igual). Há dois **escopos** de sessão:

| Escopo | Como se obtém | O que acessa |
|---|---|---|
| `full` (telefone verificado) | Código OTP no celular | Todos os grupos da pessoa, criar grupo, perfil, avisos de todos os grupos |
| `group` (acesso rápido) | Link pessoal enviado pelo admin, ou entrada rápida pelo convite | **Só aquele grupo** (`gid` no token) e só a própria participação; avisos daquele grupo |

Payload do JWT:

- `full`: `{ sub, tv, scope: 'full' }`;
- `group`: `{ sub, tv, scope: 'group', gid, mid, lv }`. Para tokens `group`, a strategy também confere que a associação `mid` está ativa e que `group_members.link_version === lv`.

**Por que dois escopos:** o admin digita o telefone de outra pessoa e recebe o link dela. Se esse link desse uma sessão completa, o admin de um racha teria acesso a todos os grupos daquela pessoa (sequestro de conta). Com o escopo `group`, quem tem o link só age **dentro do grupo daquele admin**, onde ele já tem poder de ajustar tudo. Para ver todos os grupos, a pessoa prova o número uma vez por OTP.

#### As três portas de entrada (todas sem senha)

1. **Telefone + código (OTP)**, o caminho "parecido com o WhatsApp":
   - `POST /auth/otp/request { phone }` gera um código de 6 dígitos (`crypto.randomInt`), grava `bcrypt(code)` em `phone_verifications` (validade 10 min) e chama `OtpSender.sendCode(phone, code)`. A resposta é sempre um 202 genérico, para não revelar se o número tem conta.
   - Limites: 1 pedido a cada 60s e 5 por hora por telefone (contados na tabela), mais o throttle por IP.
   - `POST /auth/otp/verify { phone, code, name? }`: até 5 tentativas por código; o código só vale uma vez (`consumed_at`). Se o telefone ainda não tem usuário, `name` é obrigatório e a conta é criada. Marca `phone_verified_at` e emite um JWT `full`.
   - **Canal do código: decisão pendente do usuário (custo).** A interface `OtpSender` isola a escolha:
     - v1 traz `ConsoleOtpSender`, que só funciona com `NODE_ENV=development`: loga o código e o devolve em `devCode` na resposta, para testes;
     - fase seguinte: `SmsOtpSender` (Zenvia/Twilio etc.) ou `WhatsAppOtpSender` (WhatsApp Business Cloud API, pago por conversa), escolhidos por `OTP_CHANNEL`;
     - em produção, sem canal configurado, o login por OTP fica desligado e as portas 2 e 3 continuam funcionando.

2. **Link pessoal (admin cadastra nome + telefone)**:
   - o admin chama `POST /groups/:g/members { name, phone }`. Se já existe usuário com esse telefone, ele é **reaproveitado** (uma pessoa, vários grupos); se não, nasce um usuário com `phone_verified_at = NULL`;
   - nasce a associação `player` com o token do link: 32 bytes aleatórios, base64url, **só o SHA-256** em `group_members.access_token_hash`. O texto puro é devolvido **uma única vez**;
   - o admin compartilha por "Copiar" ou "Enviar no WhatsApp" (`https://wa.me/<telefone>?text=...`, montado no frontend, sem integração);
   - o jogador abre `/link/:token`, o frontend chama `POST /auth/link { token }` e recebe o JWT `group`. A URL é limpa (`navigate(..., { replace: true })`);
   - gerar outro link (`POST .../personal-link`) faz `link_version++` e troca o hash. Remover o membro faz soft delete e limpa o hash. As duas ações derrubam na hora as sessões `group` daquele vínculo.

3. **Link de convite do grupo** (um link só, colado no grupo do WhatsApp):
   - o admin gera um código (16 bytes base64url, **só o SHA-256** em `groups.invite_code_hash`). Ele pode gerar outro ou desligar o convite;
   - `/convite/:code` → `GET /invites/:code` (pública, com throttle) mostra o nome do grupo;
   - a pessoa entra de um destes jeitos:
     - **a)** já logada com escopo `full` → `POST /groups/join { code }`, entra como `player`;
     - **b)** "Entrar com meu telefone" → OTP (porta 1) → `join`;
     - **c)** **entrada rápida** (enquanto `INVITE_QUICK_JOIN=true`, que é o padrão até existir canal de OTP): `POST /invites/:code/quick-join { name, phone }` cria usuário + associação e devolve um JWT `group`. **Só é aceita se o telefone não tem usuário nenhum.** Se o número já existe, a resposta é 409 "Este número já tem cadastro: entre com o código no celular ou peça o link ao administrador". Isso evita que alguém se passe por uma pessoa já cadastrada.
   - Risco aceito na entrada rápida: alguém pode usar um número novo que não é dele. O impacto fica restrito àquele grupo, e o admin pode remover. Quando o canal de OTP existir, desligar `INVITE_QUICK_JOIN` faz o convite sempre exigir o código.

**Upgrade de `group` para `full`:** em "Perfil → Confirmar meu telefone" a pessoa faz o OTP e passa a ver todos os seus grupos.

Garantias gerais:

- tokens, códigos e links nunca são logados, e os hashes têm `@Exclude`;
- respostas sempre por DTO e `ClassSerializerInterceptor` global;
- `helmet`, CORS restrito e `@nestjs/throttler` em `/auth/*`, `/invites/*` e `/groups/join` (10 req/min por IP; em várias instâncias, storage Redis);
- mensagens genéricas nos erros de autenticação (401/404);
- o token fica em `localStorage`, como manda a regra do frontend.

### Autorização por grupo (admin é por grupo, não global)

- **`JwtAuthGuard` (global)**: autentica e põe `req.user = { userId, scope, groupId?, memberId? }`.
- **`GroupRoleGuard` (global)**: age em rotas com `@GroupMember()` ou `@GroupRoles(MemberRole.ADMIN)`, que têm `:groupId`.
  1. Token `group` com `gid ≠ :groupId` → **404**.
  2. Busca `group_members` por `(group_id, user_id, deleted_at IS NULL)` e o grupo ativo. Sem associação → **404** "Grupo não encontrado" (não revela que o grupo existe).
  3. Papel insuficiente → **403** "Apenas administradores do grupo".
  4. Põe `req.membership = { groupId, memberId, role }`.
- **`@RequireFullSession()`**: em criar grupo, listar todos os meus grupos e entrar por código já logado. Token `group` → 403 "Confirme seu telefone para acessar".
- **Isolamento:**
  - o `groupId` vem **sempre** do `req.membership`, nunca do body;
  - recursos filhos são buscados por `(id AND group_id)` (`matchId`, `memberId`, `userId` alvo do admin); id de outro grupo → 404 (cobre IDOR);
  - `GET /notifications` filtra por `user_id` e, em token `group`, também por `group_id = gid`.
- **Regras de papel:**
  - não remover nem rebaixar o **último admin** (422);
  - o admin promove membros;
  - qualquer membro pode sair, menos o último admin.
- Esconder botões no frontend é só UX. O critério "negado no backend" fica coberto pelo guard e por testes e2e.

### Prazo de resposta (decisão do usuário)

O jogo tem três horários, todos `timestamptz` UTC, com a regra `reminder_at < response_deadline_at ≤ scheduled_at`:

| Campo | Regra |
|---|---|
| `scheduled_at` | data e horário do jogo |
| `response_deadline_at` | o admin define ao criar ou ajustar; padrão `scheduled_at − groups.default_deadline_minutes` (120 = **2h antes**, "padrão sugerido; decisão a confirmar") |
| `reminder_at` (pode ficar vazio) | quando lembrar quem não respondeu; padrão `response_deadline_at − groups.default_reminder_minutes` (180); fica `NULL` se cair no passado |

Quem pode alterar o quê:

- **Jogador:** altera a própria resposta (e a vaga de goleiro) só com o jogo `scheduled` e `agora < response_deadline_at`. Depois → 409 "Prazo para alterar a resposta encerrado. Fale com o administrador".
- **Admin:** "até o horário do jogo ajusta tudo". Altera qualquer confirmação/vaga do próprio grupo e o próprio jogo enquanto `agora < scheduled_at`, pelos endpoints de admin, e grava `updated_by_user_id` para auditoria. Depois do horário só pode encerrar ou cancelar.

### Avisos (obrigatórios) — canal isolado + agendamento Bull

**Porta de saída (interface):**

```typescript
// src/modules/notifications/channels/notification-sender.interface.ts (contrato, não implementação)
export interface NotificationSender {
  readonly channel: NotificationChannel;              // 'in_app' | 'web_push' | 'whatsapp' | 'email'
  send(batch: OutgoingNotification[]): Promise<void>; // em lote, para escala
}
export const NOTIFICATION_SENDERS = Symbol('NOTIFICATION_SENDERS');
```

- Os senders ativos vêm de `NOTIFICATION_CHANNELS` (lista separada por vírgulas). O `NotificationsModule` faz o binding com `useFactory`.
- **v1 = `InAppNotificationSender`**: grava em `notifications` com `INSERT ... ON CONFLICT (user_id, dedupe_key) DO NOTHING`, em lotes de 500. O frontend mostra um sino com contador, a página `/avisos` e um banner no jogo.
- **Fase seguinte (decisão pendente):** `WebPushNotificationSender` (gratuito, service worker + VAPID), `WhatsAppNotificationSender` (pago) e `EmailNotificationSender`. Basta implementar a interface e ligar por env, sem mexer nos use-cases.
- O `OtpSender` segue o mesmo padrão (`OTP_SENDER` + `OTP_CHANNEL`).

**Agendamento** (`how-to-use-scheduler-bull-redis-backend.md`):

1. **Lembrete para quem não respondeu**
   - `MatchRemindersScheduler` com `@Cron('* * * * *', { name: 'match-reminders-sweep', timezone: 'UTC' })`.
   - **Reserva atômica**, que é segura com várias instâncias:

     ```sql
     UPDATE matches SET reminder_sent_at = now()
      WHERE status = 'scheduled' AND reminder_at <= now() AND reminder_sent_at IS NULL
        AND response_deadline_at > now()
      RETURNING id
     ```

   - Para cada id, enfileira na fila `notifications` o job `match.reminder` com `jobId = reminder:<matchId>` (idempotente).
   - `NotificationsProcessor` → `NotifyPendingMembersUseCase`: busca os membros ativos **sem** confirmação e envia para eles: "Racha <grupo>: você ainda não respondeu para o jogo de <dia> às <hora>. Prazo até <hora>." `dedupe_key = reminder:<matchId>:<reminderAtISO>`.
   - Por que varredura e não um job atrasado por jogo: sobrevive a edições do jogo e a restarts sem gerenciar jobs. O custo é uma query indexada por minuto (índice parcial `matches(reminder_at) WHERE status='scheduled' AND reminder_sent_at IS NULL`).
2. **Aviso de mudança de horário**
   - `UpdateMatchUseCase`, quando `scheduled_at` muda: depois do commit, enfileira `match.time-changed` com `{ matchId, oldScheduledAt, newScheduledAt }` e `jobId = time:<matchId>:<newISO>`.
   - Se o novo `reminder_at` cair no futuro, zera `reminder_sent_at` (o lembrete volta a valer).
   - O processor avisa **todos os membros ativos**, menos quem fez a mudança: "Horário alterado: <antigo> → <novo>". `dedupe_key = time:<matchId>:<newISO>`.
   - A requisição HTTP não espera o envio.
3. **Cancelamento** (Should): o mesmo caminho, com o job `match.cancelled`.
4. Fila com `attempts: 3` e backoff exponencial (padrão do `SchedulerModule`). Logs com `Logger` em cada job. Bull Board em `/api/queues` só com `NODE_ENV=development`.

### Backend Structure

#### Files to Create

```
backend/src/
├── main.ts                                   (ALTERAR: guards globais, ClassSerializerInterceptor, helmet, CORS, Swagger bearer)
├── app.module.ts                             (ALTERAR: remover HelloWorld; Config, TypeORM, SchedulerModule, DiscoveryModule,
│                                              BullModule.registerQueue('scheduler'), CronSchedulerRegistry, Throttler,
│                                              Auth, Health, Users, Groups, Matches, Notifications)
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts                    (otp/request, otp/verify, link, me)
│   ├── strategies/jwt.strategy.ts            (valida active, token_version e, no escopo group, membro + link_version)
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   ├── group-role.guard.ts
│   │   └── full-session.guard.ts
│   ├── channels/
│   │   ├── otp-sender.interface.ts           (OtpSender + token OTP_SENDER)
│   │   └── console-otp-sender.ts             (só dev)
│   ├── dto/
│   │   ├── request-otp.dto.ts
│   │   ├── verify-otp.dto.ts
│   │   ├── link-login.dto.ts
│   │   └── auth-response.dto.ts
│   └── use-cases/
│       ├── interfaces.ts
│       ├── request-otp.usecase.ts
│       ├── verify-otp.usecase.ts
│       ├── exchange-personal-link.usecase.ts
│       └── issue-access-token.usecase.ts
├── common/
│   ├── decorators/
│   │   ├── public.decorator.ts
│   │   ├── group-roles.decorator.ts          (@GroupRoles, @GroupMember)
│   │   ├── require-full-session.decorator.ts
│   │   ├── current-user.decorator.ts
│   │   ├── current-membership.decorator.ts
│   │   └── cron.decorator.ts                 (@Cron + CronSchedulerRegistry, conforme a regra)
│   ├── scheduler/scheduler.module.ts         (BullModule.forRootAsync com REDIS_*)
│   ├── types/
│   │   ├── authenticated-user.ts
│   │   └── group-membership-context.ts
│   └── utils/
│       ├── secure-token.util.ts              (randomBytes base64url + sha256)
│       └── phone.util.ts                     (normaliza para só dígitos com DDI: 55 + DDD + número)
├── database/
│   ├── entities/junction.entity.ts           (NOVO; super*.entity.ts já existem)
│   └── migrations/                           (7 novas)
└── modules/
    ├── health/
    │   ├── health.module.ts
    │   └── health.controller.ts
    ├── users/
    │   ├── users.module.ts
    │   ├── entities/
    │   │   ├── user.entity.ts
    │   │   └── phone-verification.entity.ts
    │   ├── dto/
    │   │   ├── user-response.dto.ts
    │   │   └── update-profile.dto.ts
    │   └── users.controller.ts               (PATCH /v1/users/me)
    ├── groups/
    │   ├── groups.module.ts
    │   ├── groups.controller.ts              (/v1/groups, /v1/groups/join)
    │   ├── invites.controller.ts             (/v1/invites/:code, /v1/invites/:code/quick-join)
    │   ├── members.controller.ts             (/v1/groups/:groupId/members)
    │   ├── entities/
    │   │   ├── group.entity.ts
    │   │   └── group-member.entity.ts
    │   ├── enums/member-role.enum.ts
    │   ├── dto/                              (create/update-group, join-group, quick-join, group-response,
    │   │                                      my-group-item, invite-preview, invite-code-response,
    │   │                                      create/update-member, member-response, personal-link-response)
    │   └── use-cases/
    │       ├── interfaces.ts
    │       ├── create-group.usecase.ts
    │       ├── list-my-groups.usecase.ts
    │       ├── get-group.usecase.ts
    │       ├── update-group.usecase.ts
    │       ├── regenerate-invite-code.usecase.ts
    │       ├── disable-invite-code.usecase.ts
    │       ├── preview-invite.usecase.ts
    │       ├── join-group-by-invite.usecase.ts
    │       ├── quick-join-by-invite.usecase.ts
    │       ├── add-member-by-phone.usecase.ts
    │       ├── list-members.usecase.ts
    │       ├── update-member.usecase.ts
    │       ├── remove-member.usecase.ts
    │       ├── leave-group.usecase.ts
    │       └── regenerate-personal-link.usecase.ts
    ├── matches/
    │   ├── matches.module.ts
    │   ├── matches.controller.ts
    │   ├── entities/
    │   │   ├── match.entity.ts
    │   │   └── attendance.entity.ts          (extends JunctionEntity)
    │   ├── enums/
    │   │   ├── match-status.enum.ts
    │   │   └── attendance-status.enum.ts
    │   ├── dto/                              (create/update-match, list-matches-query, upsert-attendance,
    │   │                                      admin-set-attendance, match-response, match-summary-response,
    │   │                                      attendance-admin-item-response)
    │   └── use-cases/
    │       ├── interfaces.ts
    │       ├── create-match.usecase.ts       (calcula os padrões de prazo/lembrete)
    │       ├── update-match.usecase.ts       (enfileira match.time-changed)
    │       ├── finish-match.usecase.ts
    │       ├── cancel-match.usecase.ts
    │       ├── get-current-match.usecase.ts
    │       ├── list-matches.usecase.ts
    │       ├── build-match-summary.usecase.ts
    │       ├── upsert-my-attendance.usecase.ts
    │       ├── admin-set-attendance.usecase.ts
    │       ├── claim-goalkeeper-slot.usecase.ts
    │       ├── release-goalkeeper-slot.usecase.ts
    │       └── list-match-attendances.usecase.ts
    └── notifications/
        ├── notifications.module.ts           (registerQueue('notifications'), binding NOTIFICATION_SENDERS)
        ├── notifications.controller.ts       (/v1/notifications)
        ├── entities/notification.entity.ts
        ├── enums/
        │   ├── notification-type.enum.ts
        │   └── notification-channel.enum.ts
        ├── channels/
        │   ├── notification-sender.interface.ts
        │   └── in-app-notification-sender.ts
        ├── schedulers/match-reminders.scheduler.ts      (@Cron a cada minuto)
        ├── processors/notifications.processor.ts        (@Processor('notifications'))
        ├── dto/
        │   ├── list-notifications-query.dto.ts
        │   └── notification-response.dto.ts
        └── use-cases/
            ├── interfaces.ts
            ├── enqueue-match-notification.usecase.ts    (usado pelos use-cases de matches)
            ├── notify-pending-members.usecase.ts
            ├── notify-match-time-changed.usecase.ts
            ├── list-my-notifications.usecase.ts
            └── mark-notifications-read.usecase.ts
```

Remover: `src/modules/hello-world/` inteiro (ver 0.1).

#### Entity Definition

Todas usam `timestamptz`, colunas snake_case via `@Column({ name })` e `@JoinColumn({ name })` explícito.

```typescript
// users (SuperWithSoftDeleteEntity)
name: string                 // varchar(100)
phone: string                // varchar(20) UNIQUE NOT NULL (só dígitos, com DDI)
phoneVerifiedAt: Date|null   // preenchido após OTP
active: boolean              // default true
tokenVersion: number         // int default 0 ("tv" no JWT)
lastLoginAt: Date|null

// phone_verifications (SuperEntity)
phone: string                // varchar(20)
codeHash: string             // varchar(255) bcrypt, @Exclude
expiresAt: Date
attempts: number             // smallint default 0
consumedAt: Date|null

// groups (SuperWithSoftDeleteEntity)
name: string                       // varchar(100)
timezone: string                   // varchar(50) default 'America/Sao_Paulo'
defaultLocation: string|null       // varchar(150)
defaultDeadlineMinutes: number     // int default 120
defaultReminderMinutes: number     // int default 180 (antes do prazo)
inviteCodeHash: string|null        // char(64) UNIQUE, @Exclude (null = convite desligado)
createdByUserId: number            // FK users

// group_members (SuperWithSoftDeleteEntity)
groupId: number; userId: number    // FKs
role: MemberRole                   // enum member_role ('admin'|'player') default 'player'
accessTokenHash: string|null       // char(64) UNIQUE, @Exclude (link pessoal)
linkVersion: number                // int default 0 ("lv" no JWT de escopo group)

// matches (SuperEntity; histórico permanece)
groupId: number; createdByUserId: number
scheduledAt: Date
responseDeadlineAt: Date
reminderAt: Date|null
reminderSentAt: Date|null
location: string|null              // varchar(150)
status: MatchStatus                // enum match_status ('scheduled'|'finished'|'cancelled')

// attendances (JunctionEntity; PK composta)
matchId: number; userId: number    // PK + FK
status: AttendanceStatus           // enum attendance_status ('going'|'not_going')
guestsCount: number                // smallint default 0
goalkeeperSlot: 1|2|null           // smallint
updatedByUserId: number|null       // FK users (admin que alterou por último; auditoria)

// notifications (SuperEntity)
userId: number; groupId: number; matchId: number|null   // FKs
type: NotificationType             // enum notification_type ('match_reminder'|'match_time_changed'|'match_cancelled')
title: string                      // varchar(120)
body: string                       // varchar(500)
dedupeKey: string                  // varchar(120)
readAt: Date|null
```

Restrições no banco (CHECK e índices parciais são permitidos pela regra; **sem triggers/funções**):

| Tabela | Restrição / índice | Para quê |
|---|---|---|
| `users` | `UNIQUE(phone)` | telefone é a identidade |
| `phone_verifications` | `INDEX (phone, created_at DESC)` | rate limit e verificação |
| `group_members` | `UNIQUE (group_id, user_id) WHERE deleted_at IS NULL` | um vínculo ativo por pessoa/grupo |
| `group_members` | `INDEX (user_id) WHERE deleted_at IS NULL` | "meus grupos" |
| `group_members` | `INDEX (group_id) WHERE deleted_at IS NULL` | lista de membros |
| `matches` | `UNIQUE (group_id) WHERE status='scheduled'` | **1 jogo ativo por grupo** |
| `matches` | `INDEX (group_id, scheduled_at DESC)` | histórico |
| `matches` | `INDEX (reminder_at) WHERE status='scheduled' AND reminder_sent_at IS NULL` | varredura de lembretes |
| `matches` | `CHECK (response_deadline_at <= scheduled_at)` | ordem dos horários |
| `matches` | `CHECK (reminder_at IS NULL OR reminder_at < response_deadline_at)` | ordem dos horários |
| `attendances` | `CHECK (guests_count BETWEEN 0 AND 10)` | limite de avulsos |
| `attendances` | `CHECK (status='going' OR guests_count=0)` | avulsos só para quem vai |
| `attendances` | `CHECK (goalkeeper_slot IN (1,2))` | vagas válidas |
| `attendances` | `CHECK (goalkeeper_slot IS NULL OR status='going')` | goleiro sempre "vai" |
| `attendances` | `UNIQUE (match_id, goalkeeper_slot) WHERE goalkeeper_slot IS NOT NULL` | uma pessoa por vaga |
| `attendances` | `INDEX (user_id)` | consultas por usuário |
| `notifications` | `UNIQUE (user_id, dedupe_key)` | sem aviso duplicado |
| `notifications` | `INDEX (user_id, created_at DESC)` | caixa de entrada |
| `notifications` | `INDEX (user_id) WHERE read_at IS NULL` | contador de não lidos |

#### Migrations

Em `src/database/migrations/`, com timestamps de `node -e "console.log(Date.now())"` em ordem crescente:

1. `<ts>-CreateUsersTable.ts`
2. `<ts>-CreatePhoneVerificationsTable.ts`
3. `<ts>-CreateGroupsTable.ts`
4. `<ts>-CreateGroupMembersTable.ts` (cria o tipo `member_role`)
5. `<ts>-CreateMatchesTable.ts` (cria o tipo `match_status`)
6. `<ts>-CreateAttendancesTable.ts` (cria o tipo `attendance_status`)
7. `<ts>-CreateNotificationsTable.ts` (cria o tipo `notification_type`)

Regras para as sete:

- FKs `fk_<filha>_<mae>` com `ON UPDATE CASCADE`. `ON DELETE CASCADE` de grupo/jogo para os filhos; `RESTRICT` para os autores (`created_by_user_id`) e `SET NULL` em `updated_by_user_id`.
- O `down` desfaz em ordem inversa (índices → tabela → tipo).
- Mais, se for o caso: `DropHelloWorldTable` (ver 0.1).
- Rodam sozinhas no `npm run start:dev` (script `prestart:dev`).

#### API Endpoints

Base `/api/v1`. Bearer em tudo, exceto **Pública**. "Membro" = associação ativa no grupo; "Admin" = `role=admin` **naquele grupo**; "Full" = sessão com telefone verificado.

**Saúde e autenticação**

| Method | Endpoint | Acesso | Description | Request Body | Response |
|---|---|---|---|---|---|
| GET | /api/health | Pública (neutro) | Health do devmode | - | `{ status, db, redis }` |
| POST | /auth/otp/request | Pública + throttle | Envia o código ao celular | `RequestOtpDto {phone}` | 202 `{ expiresInSeconds, devCode? }` (devCode só em dev) |
| POST | /auth/otp/verify | Pública + throttle | Valida o código; cria a conta se nova | `VerifyOtpDto {phone, code, name?}` | `AuthResponseDto {accessToken, user, scope:'full'}` · 401 · 422 nome obrigatório |
| POST | /auth/link | Pública + throttle | Troca o link pessoal por sessão do grupo | `LinkLoginDto {token}` | `AuthResponseDto {…, scope:'group', groupId}` · 401 |
| GET | /auth/me | Autenticado | Eu + escopo | - | `UserResponseDto` |
| PATCH | /users/me | Autenticado | Muda meu nome | `UpdateProfileDto {name}` | `UserResponseDto` |

**Grupos, convites e membros**

| Method | Endpoint | Acesso | Description | Request Body | Response |
|---|---|---|---|---|---|
| GET | /groups?page&limit | Full | Meus grupos (papel, próximo jogo, minha resposta) | - | `Paginated<MyGroupItemResponseDto>` |
| POST | /groups | Full | Cria grupo; o criador vira admin | `CreateGroupDto {name, timezone?, defaultLocation?, defaultDeadlineMinutes?, defaultReminderMinutes?}` | `GroupResponseDto` 201 · 422 limite |
| GET | /invites/:code | Pública + throttle | Prévia do convite | - | `InvitePreviewResponseDto {groupName, memberCount}` · 404 |
| POST | /invites/:code/quick-join | Pública + throttle (`INVITE_QUICK_JOIN`) | Entrada rápida com nome + telefone novo | `QuickJoinDto {name, phone}` | `AuthResponseDto {scope:'group'}` · 409 telefone já cadastrado · 404 |
| POST | /groups/join | Full | Entra pelo código (idempotente) | `JoinGroupDto {code}` | `GroupResponseDto` · 404 |
| GET | /groups/:groupId | Membro | Grupo + meu papel | - | `GroupResponseDto` |
| PATCH | /groups/:groupId | Admin | Nome, fuso, local e prazos padrão | `UpdateGroupDto` | `GroupResponseDto` |
| POST | /groups/:groupId/invite-code | Admin | Gera outro código de convite | - | `InviteCodeResponseDto {code, url}` (mostrado uma vez) |
| DELETE | /groups/:groupId/invite-code | Admin | Desliga o convite | - | 204 |
| GET | /groups/:groupId/members | Membro | Membros (telefone só para admin) | - | `MemberResponseDto[]` |
| POST | /groups/:groupId/members | Admin | Cadastra jogador por nome + telefone | `CreateMemberDto {name, phone}` | `PersonalLinkResponseDto {member, token, url}` 201 · 409 já é membro · 422 limite |
| DELETE | /groups/:groupId/members/me | Membro | Sair do grupo (**declarar antes** da rota `:memberId`) | - | 204 · 422 último admin |
| PATCH | /groups/:groupId/members/:memberId | Admin | Papel (promover/rebaixar) e apelido | `UpdateMemberDto {role?}` | `MemberResponseDto` · 422 último admin |
| DELETE | /groups/:groupId/members/:memberId | Admin | Remove do grupo (revoga o link) | - | 204 · 422 último admin |
| POST | /groups/:groupId/members/:memberId/personal-link | Admin | Gera outro link pessoal (revoga o anterior) | - | `PersonalLinkResponseDto` |

**Jogos e confirmações**

| Method | Endpoint | Acesso | Description | Request Body | Response |
|---|---|---|---|---|---|
| GET | /groups/:groupId/matches/current | Membro | Jogo ativo + resumo + votos + minha resposta | - | `MatchSummaryResponseDto` ou `{ match: null }` |
| GET | /groups/:groupId/matches?status&page&limit | Membro | Histórico | - | `Paginated<MatchResponseDto>` |
| GET | /groups/:groupId/matches/:matchId | Membro | Detalhe + resumo | - | `MatchSummaryResponseDto` |
| POST | /groups/:groupId/matches | Admin | Cria o jogo (um a um) | `CreateMatchDto {scheduledAt, location?, responseDeadlineAt?, reminderAt?}` | `MatchResponseDto` 201 · 409 já há jogo ativo · 400 horários inválidos |
| PATCH | /groups/:groupId/matches/:matchId | Admin | Ajusta horário/local/prazo/lembrete (até o horário do jogo) | `UpdateMatchDto` | `MatchResponseDto` (dispara o aviso se o horário mudou) · 409 |
| POST | /groups/:groupId/matches/:matchId/finish | Admin | Encerra (vai para o histórico) | - | `MatchResponseDto` |
| POST | /groups/:groupId/matches/:matchId/cancel | Admin | Cancela (avisa os membros, Should) | - | `MatchResponseDto` |
| GET | /groups/:groupId/matches/:matchId/attendances | Admin | Lista completa com pendentes e telefones | - | `AttendanceAdminItemResponseDto[]` |
| PUT | /groups/:groupId/matches/:matchId/attendance/me | Membro | Vou jogar / Não vou + avulsos | `UpsertAttendanceDto {status, guestsCount}` | `MatchSummaryResponseDto` · 409 prazo encerrado |
| PUT | /groups/:groupId/matches/:matchId/attendances/:userId | Admin | Altera a resposta de um membro (até o horário do jogo) | `AdminSetAttendanceDto {status, guestsCount, goalkeeperSlot?}` | `MatchSummaryResponseDto` · 404 não é membro |
| PUT | /groups/:groupId/matches/:matchId/goalkeepers/:slot | Membro | Assume Goleiro 1/2 | - | `MatchSummaryResponseDto` · 409 ocupada / prazo |
| DELETE | /groups/:groupId/matches/:matchId/goalkeepers/:slot | Membro (a própria vaga) / Admin (qualquer) | Libera a vaga | - | `MatchSummaryResponseDto` |

**Avisos**

| Method | Endpoint | Acesso | Description | Request Body | Response |
|---|---|---|---|---|---|
| GET | /notifications?unread&page&limit | Autenticado (escopo group: só o grupo do token) | Minha caixa de avisos | - | `Paginated<NotificationResponseDto>` + `unreadCount` |
| POST | /notifications/:id/read | Autenticado (dono) | Marca como lido | - | 204 |
| POST | /notifications/read-all | Autenticado | Marca tudo como lido | - | 204 |

`MatchSummaryResponseDto`, o contrato principal da tela do jogador:

```typescript
{
  match: { id, groupId, scheduledAt, responseDeadlineAt, reminderAt, location, status, timezone,
           canPlayerChange: boolean /* scheduled && now < deadline */, canAdminChange: boolean /* now < scheduledAt */ },
  totals: { confirmed, fieldPlayers, goalkeepers, guests, totalPresent, notGoing, pending },
  goalkeeperSlots: [{ slot: 1, user: { id, name } | null }, { slot: 2, user: { id, name } | null }],
  votes: { going: [{ userId, name, guestsCount }], goalkeeper1: [...], goalkeeper2: [...], notGoing: [...] },
  myAttendance: { status, guestsCount, goalkeeperSlot } | null,
  myRole: 'admin' | 'player'
}
```

#### DTO Validations

Base: `how-to-use-data-validation-api-backend.md`. Todos com `@ApiProperty` e exemplo.

| DTO | Campo | Validação |
|---|---|---|
| (todos) | `phone` | `@Transform(normalizePhone)`: só dígitos; com 10–11 dígitos, prefixa `55`. Depois `@Matches(/^\d{12,15}$/)` |
| `RequestOtpDto` | `phone` | regra de `phone` acima |
| `VerifyOtpDto` | `code` | `@Matches(/^\d{6}$/)` |
| | `name` | `@IsOptional @IsNotEmpty @MaxLength(100)` |
| `LinkLoginDto` | `token` | `@Length(43,43) @Matches(/^[A-Za-z0-9_-]+$/)` |
| `JoinGroupDto` | `code` | `@Length(22,22)`, base64url (o `code` de `QuickJoinDto` usa a mesma regra) |
| `QuickJoinDto` | `name`, `phone` | obrigatórios |
| `CreateGroupDto` | `name` | `@IsNotEmpty @MaxLength(100)` |
| | `timezone` | `@IsOptional @IsTimeZone` |
| | `defaultLocation` | `@MaxLength(150)` |
| | `defaultDeadlineMinutes` | `@IsInt @Min(0) @Max(10080)` |
| | `defaultReminderMinutes` | `@IsInt @Min(0) @Max(10080)` |
| `CreateMemberDto` | `name`, `phone` | `name`: `@IsNotEmpty @MaxLength(100)`; `phone` normalizado |
| `UpdateMemberDto` | `role` | `@IsOptional @IsEnum(MemberRole)` |
| `CreateMatchDto` | `scheduledAt` | `@IsISO8601({ strict: true })` |
| | `responseDeadlineAt`, `reminderAt` | `@IsOptional @IsISO8601`. O use-case aplica os padrões e valida com `dayjs.utc()`: `scheduledAt` no futuro e `reminderAt < responseDeadlineAt ≤ scheduledAt` |
| | `location` | `@IsOptional @MaxLength(150)` |
| `UpdateMatchDto` | todos | `PartialType(CreateMatchDto)` |
| `UpsertAttendanceDto` | `status` | `@IsEnum(AttendanceStatus)` |
| | `guestsCount` | `@IsInt @Min(0) @Max(10) @Type(() => Number)` |
| `AdminSetAttendanceDto` | `status`, `guestsCount` | iguais a `UpsertAttendanceDto` |
| | `goalkeeperSlot` | `@IsOptional @IsIn([1,2])` |
| params | `:groupId :matchId :memberId :userId :slot` | `ParseIntPipe`; `:slot` só 1|2 (400) |

#### Use-Case Pattern

Base: `how-to-create-use-case-backend.md`. Exemplo de interfaces (não é implementação):

```typescript
export interface UpsertMyAttendance {
  upsertMyAttendance(ctx: GroupMembershipContext, matchId: number, dto: UpsertAttendanceDto): Promise<MatchSummaryResponseDto>;
}
export interface NotifyPendingMembers {
  notifyPendingMembers(matchId: number): Promise<number /* enviados */>;
}
export interface RequestOtp {
  requestOtp(phone: string): Promise<{ expiresInSeconds: number; devCode?: string }>;
}
```

Passos de `UpsertMyAttendanceUseCase`:

1. Carregar o jogo por `(id, group_id = ctx.groupId)` → 404 se não achar.
2. `status === scheduled` e `dayjs.utc().isBefore(responseDeadlineAt)` → senão 409.
3. Upsert por `(match_id, user_id)` numa transação; `not_going` zera avulsos e vaga.
4. Devolver `buildMatchSummary`: uma agregação + nomes, ou seja, duas queries por jogo.

No `ClaimGoalkeeperSlotUseCase`, o erro `23505` no índice parcial vira 409 "Vaga de Goleiro N já ocupada por <nome>".

### Frontend Structure

Mobile-first (base 360px, toques ≥ 44px, uma coluna, botões grandes, Tailwind `sm:`/`md:` só para alargar). Todo o texto em pt-BR. Datas com dayjs `pt-br` no **fuso do grupo**.

#### Files to Create

```
frontend/src/
├── main.tsx / App.tsx                       (ALTERAR: remover demos; AuthProvider + rotas do config)
├── config/routes.config.tsx
├── services/
│   ├── api.ts
│   ├── auth.service.ts
│   ├── group.service.ts
│   ├── member.service.ts
│   ├── match.service.ts
│   └── notification.service.ts
├── contexts/
│   ├── AuthProvider.tsx                     (token, user, scope, groupId do escopo; loginWithOtp/loginWithLink/logout)
│   └── GroupProvider.tsx                    (grupo atual + meu papel)
├── hooks/
│   ├── useAuth.ts
│   ├── useGroup.ts
│   ├── useMatchSummary.ts                   (polling 20s com aba visível + refetch no foco)
│   └── useNotifications.ts                  (contador de não lidos, polling 60s)
├── types/models/
│   ├── user.ts
│   ├── group.ts
│   ├── member.ts
│   ├── match.ts
│   └── notification.ts
├── utils/
│   ├── date.utils.ts                        (UTC <-> fuso do grupo; formatos pt-br)
│   ├── phone.utils.ts                       (máscara (DD) 9XXXX-XXXX)
│   ├── error.utils.ts                       (getErrorMessage)
│   └── whatsapp.utils.ts                    (links wa.me e texto da lista)
├── components/
│   ├── guards/
│   │   ├── PrivateRoute.tsx
│   │   ├── FullSessionRoute.tsx
│   │   └── GroupAdminRoute.tsx              (só UX; o backend barra)
│   ├── layouts/
│   │   ├── AuthLayout.tsx
│   │   └── MobileLayout.tsx                 (topo: grupo + sino de avisos; navegação inferior)
│   ├── common/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── PhoneInput.tsx
│   │   ├── OtpInput.tsx
│   │   ├── Modal.tsx
│   │   ├── ConfirmModal.tsx
│   │   ├── Spinner.tsx
│   │   ├── Alert.tsx
│   │   ├── Badge.tsx
│   │   ├── MetricCard.tsx
│   │   ├── CopyLinkCard.tsx
│   │   ├── NotificationsDropdown.tsx
│   │   └── index.ts
│   ├── forms/
│   │   ├── PhoneLoginForm.tsx               (telefone → código → nome se novo)
│   │   ├── QuickJoinForm.tsx
│   │   ├── GroupForm.tsx
│   │   ├── MatchForm.tsx                    (data, hora, local, prazo [padrão 2h antes], lembrete)
│   │   └── MemberForm.tsx
│   └── sections/
│       ├── MatchHeaderSection.tsx
│       ├── DeadlineBannerSection.tsx        ("Você ainda não respondeu - prazo até 18h30")
│       ├── MyAttendanceSection.tsx
│       ├── GoalkeeperSection.tsx
│       ├── MatchTotalsSection.tsx
│       └── VotesSection.tsx
└── pages/
    ├── auth/
    │   ├── PhoneLoginPage.tsx               (/entrar)
    │   └── PersonalLinkPage.tsx             (/link/:token)
    ├── invites/InvitePage.tsx               (/convite/:code: prévia → "Entrar com meu telefone" | "Entrada rápida")
    ├── groups/
    │   ├── MyGroupsPage.tsx                 (/grupos)
    │   └── CreateGroupPage.tsx              (/grupos/novo)
    ├── match/
    │   ├── CurrentMatchPage.tsx             (/grupos/:groupId)
    │   └── MatchHistoryPage.tsx             (/grupos/:groupId/historico)
    ├── admin/
    │   ├── GroupAdminPage.tsx               (/grupos/:groupId/admin: criar/ajustar/encerrar o jogo; lista completa; editar resposta de qualquer membro)
    │   ├── MembersPage.tsx                  (/grupos/:groupId/admin/jogadores)
    │   └── GroupSettingsPage.tsx            (/grupos/:groupId/admin/config: nome, fuso, prazos padrão, convite)
    ├── notifications/NotificationsPage.tsx  (/avisos)
    ├── profile/ProfilePage.tsx              (/perfil: nome; "Confirmar meu telefone" para sessão do grupo)
    └── NotFoundPage.tsx
```

#### Telas (resumo de UX)

- **Entrada**:
  - `/entrar`: telefone com máscara → "Enviar código" → 6 dígitos (auto-avança) → nome, se a conta for nova;
  - `/link/:token`: tela de "Entrando…" → jogo do grupo;
  - `/convite/:code`: "Você foi convidado para **Racha da Quinta**" com os botões "Entrar com meu telefone" e "Entrada rápida (nome + celular)".
- **Jogador — `CurrentMatchPage`**, de cima para baixo:
  1. cabeçalho (dia/hora no fuso do grupo, local);
  2. faixa do prazo ("Você pode mudar até sáb 18h30" ou "Prazo encerrado: fale com o admin");
  3. **Vou jogar** / **Não vou jogar**;
  4. seletor de **avulsos** 0 · 1 · 2 · 3+;
  5. cartões **Goleiro 1/2** (livre/ocupado por/você);
  6. **Resumo** (Vão jogar, Avulsos, Total presentes, Goleiros, Não vão);
  7. **Mostrar votos**.

  Atualização otimista com rollback; erros 409 em `Alert`.
- **Admin**:
  - `GroupAdminPage`: `MatchForm` (o prazo já vem 2h antes, editável; lembrete opcional), encerrar/cancelar, lista completa com **pendentes** e edição da resposta de qualquer membro até o horário do jogo, "Copiar lista";
  - `MembersPage`: adicionar por nome + telefone → `CopyLinkCard` (Copiar / Enviar no WhatsApp), promover, gerar novo link, remover;
  - `GroupSettingsPage`: link de convite (gerar, copiar, desligar) e prazos padrão.
- **Avisos**: sino com contador no topo; `/avisos` lista lembretes e mudanças de horário com link para o jogo.

#### API Integration

Base: `how-to-consume-api-frontend.md`. A versão vai em cada path:

```typescript
export const MatchService = {
  getCurrent: (groupId: number) => api.get<MatchSummary>(`/v1/groups/${groupId}/matches/current`),
  upsertMyAttendance: (groupId: number, matchId: number, body: UpsertAttendance) =>
    api.put<MatchSummary>(`/v1/groups/${groupId}/matches/${matchId}/attendance/me`, body),
};
export const AuthService = {
  requestOtp: (phone: string) => api.post<RequestOtpResult>('/v1/auth/otp/request', { phone }),
  verifyOtp: (body: VerifyOtp) => api.post<AuthResponse>('/v1/auth/otp/verify', body),
};
```

O 401 limpa o storage no interceptor. O `PrivateRoute` redireciona para `/entrar?redirect=...` e preserva `/convite/:code`.

---

## Business Rules Implementation

1. **Prazo de resposta**
   - Where: `UpsertMyAttendanceUseCase`, `ClaimGoalkeeperSlotUseCase`, `ReleaseGoalkeeperSlotUseCase`
   - Logic: o jogador só altera com `scheduled` e `now < response_deadline_at`; senão 409.
2. **Admin ajusta tudo até o horário do jogo**
   - Where: `UpdateMatchUseCase`, `AdminSetAttendanceUseCase`, release de goleiro pelo admin
   - Logic: permitido com `now < scheduled_at`; grava `updated_by_user_id`; depois disso só encerrar/cancelar.
3. **Padrões de horário**
   - Where: `CreateMatchUseCase`/`UpdateMatchUseCase`
   - Logic: preenche `responseDeadlineAt` e `reminderAt` a partir dos padrões do grupo. Valida `reminderAt < deadline ≤ scheduledAt` e `scheduledAt` no futuro → 400. O CHECK no banco garante o mesmo.
4. **Um jogo ativo por grupo, sem recorrência**
   - Where: `CreateMatchUseCase` + índice parcial
   - Logic: 409 se já houver `scheduled`.
5. **Goleiro**: vaga exclusiva pelo índice parcial (409 com o nome de quem ocupa); assumir a vaga põe `going`.
6. **Avulsos**: 0..10, só com `going`. **Sem limite de vagas** no jogo.
7. **Último admin**: 422 ao remover, rebaixar ou sair.
8. **Telefone como identidade**
   - Where: `AddMemberByPhoneUseCase` (reaproveita o usuário pelo telefone), `QuickJoinByInviteUseCase` (só com telefone novo), `VerifyOtpUseCase` (cria ou acha pelo telefone)
9. **OTP**
   - Where: `RequestOtpUseCase`/`VerifyOtpUseCase`
   - Logic: código de 6 dígitos em bcrypt, 10 min, 5 tentativas, uso único; 1/min e 5/h por telefone. Resposta genérica.
10. **Revogação**
    - Where: `RegeneratePersonalLinkUseCase`, `RemoveMemberUseCase`
    - Logic: `link_version++` + troca/limpeza do hash (sessões `group` caem). "Sair de todos os dispositivos" (Could) faz `users.token_version++`.
11. **Lembrete**
    - Where: `MatchRemindersScheduler` → `NotifyPendingMembersUseCase`
    - Logic: reserva atômica de `reminder_sent_at`; só membros ativos sem resposta; `dedupe_key`.
12. **Aviso de mudança de horário**
    - Where: `UpdateMatchUseCase` → fila → `NotifyMatchTimeChangedUseCase`
    - Logic: só quando `scheduled_at` muda; todos os membros ativos, menos o autor; reabre o lembrete se aplicável.
13. **Criação de grupo**: só sessão `full`; grupo + associação admin numa transação; limite anti-abuso de 20 grupos criados por usuário.
14. **Limites**: até 500 membros ativos por grupo (configurável); paginação com `limit` ≤ 50.

---

## Data Flow

```
[Jogador toca "Vou jogar" + 2 avulsos]
     │
     ↓
[CurrentMatchPage] ──(otimista +3)──→ [MatchService.upsertMyAttendance]
     │                                    │  PUT /api/v1/groups/:g/matches/:m/attendance/me
     │                                    ↓
     │                               [JwtAuthGuard → JwtStrategy (ativo, tv, escopo/lv)]
     │                                    ↓
     │                               [GroupRoleGuard → req.membership]
     │                                    ↓
     │                               [UpsertMyAttendanceUseCase: jogo do grupo? antes do prazo? upsert]
     │                                    ↓
     │                               [BuildMatchSummaryUseCase → PostgreSQL]
     ↓                                    ↓
[Total presentes +3] ←────────── [200 MatchSummaryResponseDto]

[Bull @Cron a cada minuto] → [reserva reminder_sent_at] → [fila notifications: match.reminder]
     → [NotificationsProcessor → NotifyPendingMembersUseCase → NotificationSender(s): in_app]
     → [notifications] → [sino no app (polling 60s)]

[Admin muda o horário] → [UpdateMatchUseCase] → (após commit) [fila: match.time-changed] → [aviso para todos]
```

---

## Escala e operação (mais de 200 usuários, meta de muitos grupos)

- **Stateless** (JWT): o backend escala horizontalmente.
- **Throttler e Bull com várias instâncias:** o throttler é em memória por instância no v1; com várias instâncias, trocar para storage Redis. O Bull já é distribuído; a varredura do `@Cron` é segura em várias instâncias pela reserva atômica com `UPDATE ... RETURNING` e pelo `jobId` único.
- **Banco:**
  - consultas quentes cobertas por índices: membros ativos por usuário e por grupo, jogo ativo por grupo, PK de `attendances`, caixa de avisos por usuário;
  - o resumo é uma agregação sobre as confirmações de **um** jogo;
  - o envio de avisos é em lote (500 por `INSERT`);
  - milhares de grupos e dezenas de milhares de usuários cabem num Postgres comum.
- **Atualização entre celulares:** polling de 20s com a aba visível + refetch no foco. Quem votou vê o resultado na hora, pela resposta do PUT.
  - Estimativa: 5.000 telas abertas ≈ 250 GETs/s leves.
  - Evolução: cache do resumo no Redis, invalidado a cada voto, e depois SSE por jogo (`how-to-implement-realtime-sse-mqtt-backend.md`).
- **Custos variáveis isolados:** OTP e canais externos de aviso ficam atrás das interfaces `OtpSender`/`NotificationSender`. O v1 tem custo zero (console em dev + aviso in-app).
- **Observabilidade:** `Logger` nos use-cases sensíveis e nos jobs; Bull Board em dev. Nunca logar código, token ou link.

---

## Decisões pendentes (para o usuário confirmar)

1. **Canal do código OTP** (SMS ou WhatsApp, com custo por mensagem). Até decidir:
   - produção funciona com link pessoal + entrada rápida pelo convite;
   - o OTP funciona só em dev.
2. **Canal externo de avisos** (Web Push gratuito como próximo passo recomendado; WhatsApp/e-mail depois). O v1 entrega os avisos dentro do app.
3. **Prazo padrão** de 2h antes do jogo e **lembrete padrão** de 3h antes do prazo. Os dois são configuráveis por grupo e por jogo.
4. **Entrada rápida pelo convite** (`INVITE_QUICK_JOIN`): manter ligada só até o OTP ter canal?

---

## Implementation Checklist

### Reorganização / ambiente (seção 0)
- [ ] Frontend movido para `/workspace/frontend/` (com dotfiles); `frontend/frontend/`, `__MACOSX/` e `.DS_Store` removidos; `.gitignore` da raiz atualizado
- [ ] Vite: `strictPort`, proxy `/api` e alias `@`; `VITE_API_URL=/api`; axios, dayjs e vitest; demos removidas
- [ ] Backend: `prestart:dev` com `migration:run`; `HealthModule` (db + redis); hello-world removido (migration conforme 0.1); e2e ajustado
- [ ] `backend/.env` e `.env.example` com as variáveis de 0.4
- [ ] `devmode restart backend` e `devmode restart frontend`; `devmode health` OK (sem `kill`, sem `npm` manual)

### Backend
- [ ] Dependências (passport/jwt/bcrypt/dayjs/throttler/helmet/bull); `paths @/*`
- [ ] `JunctionEntity`; entidades e enums; 7 migrations (SQL puro, up/down, CHECK e índices parciais, sem trigger)
- [ ] Auth: OTP (request/verify) com `OtpSender` + `ConsoleOtpSender`; link pessoal; JWT com escopos; `JwtAuthGuard`, `GroupRoleGuard`, `FullSessionGuard`; throttle
- [ ] Grupos, convites (prévia, join, quick-join), membros (cadastro por telefone, link pessoal, papéis, último admin)
- [ ] Jogos (padrões de prazo e lembrete, um ativo por grupo), confirmações, goleiros, alteração pelo admin, resumo
- [ ] `SchedulerModule` + `@Cron`/`CronSchedulerRegistry` + `MatchRemindersScheduler` + fila `notifications` + processor
- [ ] `NotificationSender` + `InAppNotificationSender`; endpoints de avisos
- [ ] Swagger completo com `@ApiBearerAuth('JWT-auth')`; `main.ts` (guards, serializer, helmet, CORS)

### Frontend
- [ ] `api.ts` + services (versão no path)
- [ ] Providers e guards (`PrivateRoute`, `FullSessionRoute`, `GroupAdminRoute`)
- [ ] `routes.config.tsx`
- [ ] Páginas: entrar (OTP), link pessoal, convite, meus grupos, criar grupo, jogo atual, histórico, admin do jogo, jogadores, configurações, avisos, perfil
- [ ] `date.utils` (fuso do grupo; `date` + `time` → UTC ISO); `phone.utils`; layout validado em 360px

### Testing
- [ ] Jest (100% dos use-cases):
  - prazo do jogador × horário do admin (fake timers);
  - padrões de prazo e lembrete e validação da ordem;
  - 409 de goleiro;
  - último admin;
  - OTP (expirado, tentativas, uso único, rate limit);
  - link revogado (`link_version`);
  - quick-join com telefone existente → 409;
  - reaproveitamento de usuário pelo telefone;
  - isolamento entre grupos;
  - lembrete só para pendentes;
  - deduplicação;
  - aviso de horário sem o autor.
- [ ] e2e (supertest):
  - OTP (dev) → criar grupo → convite → quick-join → votar → totais;
  - **jogador 403 em `PATCH /matches/:id`, `POST /members` e `PUT /attendances/:userId`**;
  - usuário de outro grupo 404;
  - token `group` em outro grupo 404;
  - token `group` em `POST /groups` 403;
  - `/api/health` 200.
- [ ] Vitest: `MyAttendanceSection`, `GoalkeeperSection`, `PhoneLoginForm`, `date.utils`

### Architecture Diagrams (kanban-draw)
- [x] Diagramas `.kdraw` existentes analisados antes do design
- [x] Diagramas `.kdraw` criados/atualizados/removidos para refletir a mudança
- [x] Diagramas validados (validador da skill) e publicados (publisher da skill)

---

## Architecture Diagrams (kanban-draw)

Analisados e mantidos com a skill `kanban-draw-diagramas` (STEP 3 / STEP 6):

| Diagram (`.kdraw/*.json`) | Kind | Change | Why |
|---------------------------|------|--------|-----|
| `ROOT.json` | infra | Updated | Hello World → app multigrupo; PostgreSQL, Redis/Bull e canais externos futuros; refs para todas as visões |
| `infra-dos-modulos-do-backend.json` | infra | Created | Módulos NestJS, guards, scheduler, fila e senders |
| `mer-do-esquema-de-grupos-e-confirmacoes.json` | MER | Created | users, phone_verifications, groups, group_members, matches, attendances, notifications |
| `fluxo-de-entrada-do-jogador.json` | fluxograma | Created | Convite × link pessoal × telefone (OTP) e o escopo de sessão resultante |
| `sequencia-do-acesso-por-link-pessoal.json` | sequence | Created | Admin cadastra por telefone → link → JWT de escopo group |
| `sequencia-da-confirmacao-de-presenca.json` | sequence | Created | "Vou jogar + avulsos" de ponta a ponta, com o prazo |
| `sequencia-do-lembrete-para-quem-nao-respondeu.json` | sequence | Created | @Cron → fila → NotificationSender → caixa de avisos |
| `fluxo-de-autorizacao-por-grupo.json` | fluxograma | Created | JWT → escopo → associação → papel → 401/404/403 |
| `fluxo-de-subida-do-ambiente-devmode.json` | fluxograma | Updated | Migrations no `prestart:dev`; health opcional no devmode ativo |
| `sequencia-do-hello-world-ponta-a-ponta.json` | sequence | Removed | O Hello World foi substituído pelos arquétipos |

- **Validated:** sim. Os 9 arquivos passam e o mapa a partir do `ROOT.json` está completo. Ressalva: o validador rodou só a checagem estrutural, porque a lib `@kanban-ai/kanban-draw` não está instalada neste ambiente.
- **Published:** sim (POST 200 para o webhook do ambiente).

---

## Notes for Developer

- **Ordem sugerida:**
  1. seção 0 e `devmode health`;
  2. entidades + migrations;
  3. auth (OTP em dev, link, escopos) + guards;
  4. grupos/membros/convites;
  5. jogos/confirmações;
  6. scheduler + avisos;
  7. frontend.
- **A autorização é do backend:** toda rota com `:groupId` tem `@GroupMember()` ou `@GroupRoles(...)`. Um teste e2e precisa quebrar se alguém esquecer.
- O `groupId` vem do guard, nunca do body. Recursos filhos por `(id, group_id)`.
- Corridas (goleiro, jogo ativo, lembrete em duplicidade) se resolvem com índices únicos parciais, `UPDATE ... RETURNING` e `jobId`/`dedupe_key`. Não usar só "consultar antes de inserir".
- Enfileirar jobs **depois do commit** da transação; um job que roda antes do commit lê dados velhos.
- Nunca devolver `codeHash`, `accessTokenHash` ou `inviteCodeHash`. Token, código e link em texto puro só saem na resposta de geração. O `devCode` só existe com `NODE_ENV=development`.
- Datas: a API só fala ISO UTC; o frontend converte no fuso do grupo.
- Fora do v1: recorrência de jogos, limite de vagas, canais externos (atrás das interfaces), mesclar contas, refresh token, SSE.
- `site/` fica fora (ver 0.3). As regras antigas em `./.rules/` e o `README.md` da raiz estão defasados; atualizar quando der.
