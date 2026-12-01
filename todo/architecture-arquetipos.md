# Architecture Document - Arquétipos de Frontend e Backend ("Hello World")

## Overview

- **Feature**: Instalar os arquétipos (estrutura-base) de frontend e backend, rodando juntos via `devmode`, com uma tela "Hello World" ligada ao backend
- **Card**: f6a39609-e366-41c4-92a0-978019b36388 ("Hello World")
- **Scope**: Full-stack + configuração do ambiente de desenvolvimento (`devmode`)
- **Created**: 2026-12-01
- **Requirements file**: `./todo/feature-arquetipos.md`
- **Requisitos cobertos**: RF01 (base de frontend), RF02 (base de backend), RF03 (rodar juntos via devmode), RF04 (Hello World ligado ao backend)

---

## Project Rule References

### Situação atual

O projeto **não possui `./.rules/`** (workspace vazio). Não há padrões locais a citar. Por isso este documento **define os padrões iniciais** e o arquétipo deve **semear o `./.rules/`** (ver "Regras a criar"), para que os próximos agentes (developer-fullstack, code-reviewer, software-architect) tenham onde se apoiar.

Os nomes de arquivos sugeridos pelos agentes do projeto (`how-to-create-use-case-backend.md`, `how-to-create-typeorm-entity-backend.md`, `how-to-document-swagger-backend.md`, `how-routing-works-frontend.md`, `how-to-consume-api-frontend.md` etc.) indicam o ecossistema esperado: **NestJS + TypeORM no backend e React no frontend**. As escolhas abaixo seguem esse ecossistema para que o arquétipo seja coerente com as regras que virão.

### Padrões definidos por este documento

1. **Monorepo simples com dois pacotes independentes**
   - Key points: `backend/` e `frontend/` na raiz, cada um com seu `package.json` e `node_modules`; sem workspaces/turborepo.
   - How it applies: menor complexidade possível; cada serviço do devmode aponta para sua própria pasta.

2. **Backend modular com use-cases (NestJS)**
   - Key points: um módulo por contexto em `src/modules/<contexto>/`; controller fino, regra no use-case (`*.usecase.ts`, método `execute`); DTOs com `class-validator`; documentação Swagger.
   - How it applies: o módulo `hello` é o molde (controller -> use-case -> DTO de resposta).

3. **API REST versionada sob `/api`**
   - Key points: prefixo global `api`; versão na rota (`/api/v1/...`); health fora da versão (`/api/health`).
   - How it applies: `GET /api/v1/hello` e `GET /api/health`.

4. **Frontend consome a API por caminho relativo via proxy**
   - Key points: o frontend sempre chama `/api/...`; em dev o proxy do Vite encaminha para `http://localhost:3000`. Nada de URL absoluta no código, nada de CORS.
   - How it applies: `services/api.ts` + `services/helloService.ts`.

5. **Sem banco até existir necessidade**
   - Key points: o Hello World não persiste dados, então **nenhum banco é conectado** nesta feature.
   - How it applies: TypeORM/PostgreSQL ficam documentados como padrão futuro (ver "Banco de dados"), sem dependência instalada agora.

### Regras a criar em `./.rules/` (parte do entregável)

Documentos curtos (o essencial, com exemplos tirados do próprio arquétipo):

| Arquivo | Conteúdo mínimo |
|---|---|
| `./.rules/SUMMARY.md` | Índice dos arquivos abaixo, com uma linha cada |
| `./.rules/backend-technology-stack.md` | Node 24, NestJS, TypeScript, Jest, class-validator, Swagger; comandos npm |
| `./.rules/backend-module-folder-structure.md` | Estrutura de `src/modules/<contexto>/` (controller, use-cases, dto, module) |
| `./.rules/how-to-create-use-case-backend.md` | Padrão `@Injectable()` + `execute()`, controller fino (exemplo: `GetHelloUseCase`) |
| `./.rules/how-to-create-api-backend.md` | Prefixo `/api`, versão `v1` na rota, Swagger nos controllers, formato de erro padrão do Nest |
| `./.rules/frontend-technology-stack.md` | React, Vite, TypeScript, React Router, Vitest; comandos npm |
| `./.rules/how-routing-works-frontend.md` | Onde ficam as rotas (`src/routes.tsx`) e as páginas (`src/pages/<Pagina>/index.tsx`) |
| `./.rules/how-to-consume-api-frontend.md` | Cliente `api.ts` (fetch), services por recurso, caminhos relativos `/api`, tratamento de erro/loading |
| `./.rules/devmode-environment.md` | Serviços do devmode, portas, onde fica o `devmode.json`, como reiniciar/ver logs |

Regras de banco (`how-to-create-typeorm-entity-backend.md`, `how-to-create-migration-backend.md`) **não** são criadas agora: nascem junto com a primeira feature que precisar de dados.

---

## Escolha de Tecnologias (e por quê)

| Camada | Escolha | Justificativa |
|---|---|---|
| Runtime | **Node.js 24** (já instalado: v24.x, npm 11) | Já disponível no ambiente; uma linguagem (TypeScript) nas duas pontas |
| Gerenciador de pacotes | **npm** | Padrão do Node, sem instalação extra; `pnpm` existe mas não traz ganho num projeto de 2 pacotes |
| Backend | **NestJS (versão estável atual) + TypeScript** | Framework mais comum para APIs Node estruturadas; módulos, injeção de dependência e testes prontos; casa com os nomes de regras esperados pelo time (use-case, TypeORM, Swagger) |
| Validação | `class-validator` + `class-transformer` (ValidationPipe global) | Padrão do NestJS; já deixa o caminho pronto para DTOs de entrada |
| Documentação da API | `@nestjs/swagger` em `/api/docs` | Baixo custo, útil para o time e para o usuário acompanhar |
| Testes backend | Jest + Supertest (vêm com o CLI do Nest) | Padrão do NestJS |
| Frontend | **React (versão estável atual) + Vite + TypeScript** | Stack de SPA mais comum e simples; Vite tem dev server rápido e proxy embutido |
| Rotas frontend | `react-router` (modo biblioteca, `createBrowserRouter`) | Padrão de fato; prepara o projeto para várias telas |
| HTTP no frontend | `fetch` nativo encapsulado em `services/api.ts` | Sem dependência extra; fácil trocar por axios depois se necessário |
| Estilo | CSS simples (`index.css` + CSS Modules por componente) | Zero dependência; usar a skill `frontend-design` para a tela inicial |
| Testes frontend | Vitest + Testing Library | Integra nativamente com Vite |
| Banco | **Nenhum nesta feature** | Hello World não precisa de dados (ver seção "Banco de dados") |

Versões: usar as versões estáveis que os geradores oficiais instalarem no momento; não fixar manualmente versões antigas. Registrar as versões efetivas em `backend-technology-stack.md` / `frontend-technology-stack.md`.

---

## Technical Design

### Estrutura de pastas (raiz)

```
/workspace
├── .devmode/
│   └── devmode.json          # cópia VERSIONADA da config (igual à de /tmp/.devmode)
├── .kdraw/                   # diagramas de arquitetura (já criados por este documento)
├── .rules/                   # padrões do projeto (criados pelo arquétipo, ver lista acima)
├── backend/                  # API NestJS
├── frontend/                 # SPA React + Vite
├── todo/
├── .gitignore                # node_modules, dist, coverage, .env, *.log
└── README.md                 # como rodar (devmode start), portas, URLs
```

Observação: não há repositório git. Recomenda-se `git init` ao final (via skill `commit`, quando o usuário pedir), com `.kdraw/`, `.rules/` e `.devmode/` versionados.

### Backend Structure

#### Como gerar

```
npx @nestjs/cli@latest new backend --package-manager npm --skip-git --strict
```

Depois: remover `app.controller.ts`, `app.service.ts` e o spec correspondente gerados por padrão (substituídos pelos módulos abaixo) e instalar `@nestjs/swagger class-validator class-transformer`.

#### Files to Create

```
backend/
├── src/
│   ├── main.ts                         # bootstrap: prefixo /api, ValidationPipe, Swagger, PORT, host 0.0.0.0
│   ├── app.module.ts                   # importa HealthModule e HelloModule
│   └── modules/
│       ├── health/
│       │   ├── health.controller.ts    # GET /api/health
│       │   └── health.module.ts
│       └── hello/
│           ├── dto/
│           │   └── hello-response.dto.ts
│           ├── use-cases/
│           │   ├── get-hello.usecase.ts
│           │   └── get-hello.usecase.spec.ts
│           ├── hello.controller.ts     # GET /api/v1/hello
│           └── hello.module.ts
├── test/
│   └── app.e2e-spec.ts                 # health + hello via Supertest
├── .env.example                        # PORT=3000
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

#### Bootstrap (`main.ts`) - comportamento esperado

- `app.setGlobalPrefix('api')`
- `app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))`
- Swagger em `/api/docs` (título do projeto, versão `1.0`)
- Porta de `process.env.PORT` com padrão `3000`; escutar em `0.0.0.0`
- `app.enableShutdownHooks()` (o devmode encerra com SIGTERM)
- **CORS desligado**: o frontend chega via proxy do Vite (mesma origem)

#### Entity Definition

Não se aplica: nenhuma entidade/tabela nesta feature.

#### API Endpoints

| Method | Endpoint | Description | Request Body | Response 200 |
|--------|----------|-------------|--------------|--------------|
| GET | `/api/health` | Liveness, usado pelo devmode | - | `{ "status": "ok" }` |
| GET | `/api/v1/hello` | Saudação do Hello World | - | `{ "message": "Hello World", "timestamp": "2026-12-01T12:00:00.000Z" }` |
| GET | `/api/docs` | Swagger UI | - | HTML |

- `timestamp` em ISO 8601 UTC (`new Date().toISOString()`), gerado pelo backend: prova visual de que a resposta veio da API e não de texto fixo no frontend.
- Erros seguem o formato padrão do NestJS (`{ statusCode, message, error }`).

#### DTOs

- `HelloResponseDto`: `message: string`, `timestamp: string` com `@ApiProperty()` (resposta; sem validação de entrada, pois não há corpo).
- Nenhum DTO de entrada nesta feature; o `ValidationPipe` global fica pronto para as próximas.

#### Use-Case Pattern

```typescript
// Padrão a ser registrado em ./.rules/how-to-create-use-case-backend.md
@Injectable()
export class GetHelloUseCase {
  execute(): HelloResponseDto {
    // monta { message: 'Hello World', timestamp: ISO atual }
  }
}
```

O `HelloController` apenas injeta o use-case e retorna `execute()`. O `HealthController` pode responder direto (não tem regra de negócio).

#### Scripts npm do backend (os do Nest CLI)

- `start:dev` (`nest start --watch`) - usado pelo devmode
- `build`, `start:prod`, `test`, `test:e2e`, `lint`

---

### Frontend Structure

#### Como gerar

```
npm create vite@latest frontend -- --template react-ts
```

Depois: instalar `react-router`; dev: `vitest @testing-library/react @testing-library/jest-dom jsdom`. Remover o conteúdo de demonstração do template (contador, logos).

#### Files to Create

```
frontend/
├── src/
│   ├── main.tsx                     # monta <RouterProvider>
│   ├── routes.tsx                   # createBrowserRouter: "/" -> Home, "*" -> NotFound
│   ├── index.css                    # estilos globais básicos
│   ├── pages/
│   │   ├── Home/
│   │   │   ├── index.tsx            # tela Hello World
│   │   │   ├── Home.module.css
│   │   │   └── Home.test.tsx
│   │   └── NotFound/
│   │       └── index.tsx
│   ├── components/                  # componentes reutilizáveis (vazio ou com um StatusBadge)
│   ├── services/
│   │   ├── api.ts                   # wrapper de fetch: base '/api', JSON, erro -> ApiError
│   │   └── helloService.ts          # getHello(): Promise<HelloResponse>
│   └── types/
│       └── hello.types.ts           # HelloResponse { message: string; timestamp: string }
├── index.html
├── vite.config.ts                   # porta 5173, host, proxy /api
├── tsconfig*.json
└── package.json
```

#### `vite.config.ts` - comportamento esperado

- `server.port: 5173`, `server.strictPort: true` (falhar em vez de trocar de porta; o devmode checa a 5173)
- `server.host: true` (escutar em 0.0.0.0; o navegador do ambiente pode não estar no mesmo host lógico)
- `server.allowedHosts: true` em dev (evita bloqueio quando acessado por nome de host diferente de localhost)
- `server.proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } }`
- `test` (Vitest): `environment: 'jsdom'`

#### Tela Home (RF04)

- Ao montar, chama `helloService.getHello()`.
- Estados: **carregando**, **sucesso** (mostra `message` em destaque + "API conectada" + horário do `timestamp`), **erro** ("Não foi possível falar com o backend" + botão "Tentar novamente").
- Visual simples e limpo; aplicar a skill `frontend-design` (acessibilidade: contraste, `role="status"`/`aria-live` para o estado).

#### API Integration

```typescript
// Padrão a ser registrado em ./.rules/how-to-consume-api-frontend.md
export const helloService = {
  getHello: () => api.get<HelloResponse>('/v1/hello'), // api.ts prefixa '/api'
};
```

`api.ts` lança um erro tipado quando `!response.ok` ou em falha de rede; as páginas tratam loading/erro.

---

## Comunicação Frontend <-> Backend

```
Navegador --http :5173--> Vite dev server --(proxy /api/*)--> NestJS :3000
                         (serve a SPA)                         (/api/health, /api/v1/hello)
```

- Protocolo: HTTP/JSON (REST).
- O frontend **só** usa caminhos relativos começando com `/api`. Isso mantém mesma origem (sem CORS) e permite, no futuro, servir frontend e API atrás de um proxy reverso (ou o backend servir o build estático) sem mudar código.
- Contrato compartilhado: tipos duplicados manualmente (`HelloResponseDto` no backend, `HelloResponse` no frontend). Simples o bastante agora; um pacote de tipos compartilhado ou geração a partir do Swagger fica para quando houver mais endpoints.
- Produção/deploy: fora do escopo desta feature.

---

## Banco de dados

- **Não usar banco nesta feature.** O Hello World não lê nem grava dados (critério do pedido: "só use banco se for necessário").
- Padrão recomendado para a primeira feature com dados: **PostgreSQL** via `POSTGRES_URL` + **TypeORM** com migrations (casa com as regras esperadas `how-to-create-typeorm-entity-backend.md` / `how-to-create-migration-backend.md`). MySQL (`MYSQL_URL`) fica disponível, sem uso.
- Observação: o MCP do Postgres falhou ao conectar nesta sessão; a porta 5432 local responde. Verificar a conexão quando a primeira feature com banco for desenhada.

---

## Configuração do devmode (RF03)

### O que foi descoberto (sem iniciar serviços)

- `devmode` lê `$KANBAN_DEVMODE_DIR/devmode.json`; no ambiente `KANBAN_DEVMODE_DIR=/tmp/.devmode` (pasta existe, vazia). O estado fica em `.status.json` na mesma pasta.
- O `--help` não documenta o schema. O formato foi confirmado inspecionando o binário e carregando configs de teste **em uma pasta temporária**, só com o painel (`devmode`) e `devmode health` (nenhum serviço foi iniciado):
  - O arquivo é um **array JSON de serviços** (um objeto `{ "services": [...] }` é rejeitado).
  - Campos de cada serviço: `name`, `description`, `command`, `workdir`, `log_file`, `env` (mapa string->string), `mode`, `prepare_commands` (array de strings), `prepare_timeout`, `startup_timeout`, `max_retries`, `health_check_type` (`http` | `tcp`), `health_check_http` (URL), `health_check_tcp` (**número da porta**, inteiro; string dá erro de parse), `health_check_label`.
  - `health_check_tcp` é a porta usada no teste TCP do start (`tcp://localhost:<porta>`). Não existe campo `port`: campos desconhecidos são ignorados silenciosamente, portanto erros de nome não aparecem como erro.
  - `mode: "command"` = comando sob demanda, executado com `devmode run <nome>` e **não** iniciado pelo `devmode start`. Serviços de longa duração omitem `mode`. (`oneshot` também é reconhecido internamente; não é necessário aqui.)
  - Timeouts em segundos (mensagem do binário: "port %d not reachable within %ds").
- Os comandos do projeto (`doing`, `done`, developer-fullstack) já usam os nomes de serviço **`backend`** e **`frontend`**: manter exatamente esses nomes.
- Portas livres verificadas: 3000 e 5173. Em uso no host: 4444 (API do kanban), 5432, 3306, 9222 - não usar.

### Arquivo a criar: `/tmp/.devmode/devmode.json`

Também salvar uma cópia idêntica e versionada em `/workspace/.devmode/devmode.json` (`/tmp` é efêmero; a cópia permite recriar a config). O conteúdo recomendado:

```json
[
  {
    "name": "backend",
    "description": "API NestJS (http://localhost:3000/api, docs em /api/docs)",
    "command": "npm run start:dev",
    "workdir": "/workspace/backend",
    "log_file": "/tmp/.devmode/backend.log",
    "env": { "PORT": "3000", "NODE_ENV": "development" },
    "prepare_commands": ["npm install --no-audit --no-fund"],
    "prepare_timeout": 300,
    "startup_timeout": 90,
    "max_retries": 3,
    "health_check_type": "http",
    "health_check_http": "http://localhost:3000/api/health",
    "health_check_tcp": 3000,
    "health_check_label": "GET /api/health"
  },
  {
    "name": "frontend",
    "description": "SPA React + Vite (http://localhost:5173), proxy /api -> backend",
    "command": "npm run dev",
    "workdir": "/workspace/frontend",
    "log_file": "/tmp/.devmode/frontend.log",
    "env": { "NODE_ENV": "development" },
    "prepare_commands": ["npm install --no-audit --no-fund"],
    "prepare_timeout": 300,
    "startup_timeout": 60,
    "max_retries": 3,
    "health_check_type": "http",
    "health_check_http": "http://localhost:5173/",
    "health_check_tcp": 5173,
    "health_check_label": "GET /"
  },
  {
    "name": "backend-test",
    "description": "Testes unitarios e e2e do backend",
    "mode": "command",
    "command": "npm test && npm run test:e2e",
    "workdir": "/workspace/backend",
    "log_file": "/tmp/.devmode/backend-test.log"
  },
  {
    "name": "frontend-test",
    "description": "Testes do frontend (Vitest) e build de verificacao",
    "mode": "command",
    "command": "npx vitest run && npm run build",
    "workdir": "/workspace/frontend",
    "log_file": "/tmp/.devmode/frontend-test.log"
  }
]
```

Notas:
- `command` é executado em shell no `workdir` (a forma exata de invocação não está documentada; se `&&` não funcionar nos comandos de teste, trocar por um script npm único, ex.: `"test:all"`).
- `prepare_commands` roda a cada start; garante dependências instaladas sem passo manual.
- O frontend não depende do backend para subir; se a API cair, a tela mostra o estado de erro (comportamento desejado).
- Não iniciar os serviços "na mão" (`npm run dev &`): sempre `devmode start` / `devmode restart <servico>`.

### Verificação do ambiente (feita pelo developer, depois de criar o código)

1. `devmode` (painel mostra `backend` e `frontend`, mais os comandos `backend-test`/`frontend-test`)
2. `devmode start` e depois `devmode health` -> `backend` e `frontend` saudáveis
3. `curl http://localhost:3000/api/v1/hello` e `curl http://localhost:5173/api/v1/hello` (o segundo prova o proxy)
4. Abrir `http://localhost:5173` (Playwright) e conferir "Hello World" + "API conectada"
5. `devmode run backend-test` e `devmode run frontend-test`

---

## Business Rules Implementation

1. **Saudação vem do backend**
   - Where: `GetHelloUseCase` (backend)
   - Logic: retorna `message = "Hello World"` e `timestamp` ISO UTC do momento da requisição
   - Validation: teste unitário do use-case (mensagem fixa, timestamp ISO válido); e2e `GET /api/v1/hello` = 200

2. **Health sem dependências**
   - Where: `HealthController`
   - Logic: responde `{ status: "ok" }` sem tocar em recursos externos (não há banco)
   - Validation: e2e `GET /api/health` = 200; `devmode health` saudável

3. **Frontend mostra o estado real da integração**
   - Where: `pages/Home`
   - Logic: carregando -> sucesso (mensagem + "API conectada") ou erro (mensagem amigável + tentar novamente)
   - Validation: teste com `fetch` mockado para sucesso e erro

---

## Data Flow

```
[Usuário abre http://localhost:5173]
     │
     ↓
[pages/Home] ──→ [helloService.getHello()] ──→ [api.ts: GET /api/v1/hello]
     │                                              │
     │                                              ↓ (proxy do Vite)
     │                                         [HelloController  :3000]
     │                                              │
     │                                              ↓
     │                                         [GetHelloUseCase.execute()]
     │                                              │   (sem banco)
     ↓                                              ↓
[Mostra "Hello World" + API conectada] ←── [200 { message, timestamp }]
```

---

## Implementation Checklist

### Ambiente / raiz
- [ ] `.gitignore` na raiz (node_modules, dist, coverage, .env, *.log)
- [ ] `README.md` com como rodar, portas e URLs
- [ ] `/tmp/.devmode/devmode.json` criado com o conteúdo acima
- [ ] Cópia idêntica em `/workspace/.devmode/devmode.json`

### Backend
- [ ] Gerar projeto Nest em `backend/` (npm, sem git, strict)
- [ ] Remover controller/service de exemplo
- [ ] `main.ts`: prefixo `api`, ValidationPipe, Swagger `/api/docs`, PORT, `0.0.0.0`, shutdown hooks
- [ ] `HealthModule` com `GET /api/health`
- [ ] `HelloModule` com controller, `GetHelloUseCase`, `HelloResponseDto`
- [ ] `.env.example`

### Frontend
- [ ] Gerar projeto Vite `react-ts` em `frontend/` e limpar o demo
- [ ] `vite.config.ts` (porta 5173 strict, host, allowedHosts, proxy `/api`, Vitest jsdom)
- [ ] `routes.tsx` com Home e NotFound
- [ ] `types/hello.types.ts`, `services/api.ts`, `services/helloService.ts`
- [ ] `pages/Home` com estados carregando/sucesso/erro (skill `frontend-design`)

### Regras do projeto
- [ ] Criar os arquivos de `./.rules/` listados em "Regras a criar", com `SUMMARY.md`

### Testing
- [ ] Unit: `get-hello.usecase.spec.ts`
- [ ] E2E backend: `/api/health` e `/api/v1/hello`
- [ ] Frontend: `Home.test.tsx` (sucesso e erro com fetch mockado)
- [ ] `devmode start` + `devmode health` saudáveis; validação visual via Playwright

### Architecture Diagrams (kanban-draw)
- [x] Existing `.kdraw` diagrams analyzed before designing (não existiam)
- [x] `.kdraw` diagrams created to reflect this change
- [x] Diagrams validated (skill validator) and published (skill publisher)
- [ ] Developer: se a implementação divergir (portas, rotas, nomes), atualizar `.kdraw/` e republicar

---

## Architecture Diagrams (kanban-draw)

Não havia `.kdraw/` no projeto; o mapa foi criado do zero a partir deste design.

| Diagram (`.kdraw/*.json`) | Kind | Change | Why |
|---------------------------|------|--------|-----|
| `ROOT.json` | infra | Created | Raiz: Usuário -> Frontend (React/Vite :5173) -> Backend (NestJS :3000), com o devmode supervisionando ambos. Registra a decisão de não ter banco agora |
| `sequencia-do-hello-world-ponta-a-ponta.json` | sequence | Created | Caso de uso RF04: Home -> proxy Vite -> HelloController -> GetHelloUseCase e retorno. Aberto pelos nós Frontend e Backend do ROOT |
| `fluxo-de-subida-do-ambiente-devmode.json` | fluxograma | Created | Como o devmode sobe cada serviço (prepare, spawn, checagem de porta, retries, health HTTP). Aberto pelo nó devmode do ROOT |

Grafo de refs: `ROOT.json` -> `sequencia-do-hello-world-ponta-a-ponta.json` (pelos nós `frontend` e `backend`); `ROOT.json` -> `fluxo-de-subida-do-ambiente-devmode.json` (pelo nó `devmode`).

- **Validated:** sim (validador da skill, mapa completo OK). Aviso: a lib `@kanban-ai/kanban-draw` não está instalada no ambiente, então a validação foi a checagem estrutural de reserva da skill, não os parsers completos da lib.
- **Published:** sim (POST 200 no webhook do ambiente).

---

## Notes for Developer

- **Nomes dos serviços do devmode são `backend` e `frontend`**: os comandos `/doing` e `/done` dependem disso.
- **`health_check_tcp` é inteiro** (porta). Campos com nome errado são ignorados sem erro: copie o JSON exatamente.
- **`strictPort` no Vite é obrigatório**: sem ele, se a 5173 estiver ocupada o Vite sobe em outra porta e o devmode marca falha sem motivo claro.
- **Backend em `0.0.0.0`** e Vite com `host: true`: o navegador do ambiente (Playwright via CDP) pode não acessar por `localhost` do mesmo processo.
- **Não habilitar CORS** "por garantia": a comunicação é pelo proxy. Se aparecer erro de CORS, o frontend está chamando URL absoluta, o que é o erro real.
- **Não adicionar TypeORM/drivers de banco** nesta feature.
- Os geradores (`@nestjs/cli new`, `create vite`) podem fazer perguntas; usar as flags indicadas para rodar sem interação e confirmar que não criaram `.git` dentro das subpastas.
- `nest start --watch` recompila sozinho; `devmode restart backend` só é necessário se o processo travar ou mudar dependência/config.
- Se a implementação mudar algo que aparece nos diagramas (porta, rota, nome de componente), atualizar `.kdraw/` e rodar o publicador da skill `kanban-draw-diagramas`.
