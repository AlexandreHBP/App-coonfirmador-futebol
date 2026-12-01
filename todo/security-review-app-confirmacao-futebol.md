# Security Review Report - App de Confirmação de Futebol (re-revisão)

## Executive Summary

- **Review date**: 2026-12-01 (segunda rodada, após correções do relatório anterior)
- **Reviewed files**: 74 arquivos alterados desde a revisão anterior (backend `auth/**`, `modules/groups/**`, `modules/users/**`, migration `1796096508000-AddExpirationToInvitesAndLinks.ts`, `main.ts`; frontend `contexts/AuthProvider.tsx`, `services/auth.service.ts`, `services/api.ts`, `pages/admin/MembersPage.tsx`, `pages/profile/ProfilePage.tsx`) + releitura dos guards/strategy.
- **Validação**: testes reais contra a API em `localhost:3000` (devmode, `NODE_ENV=development`, `OTP_CHANNEL=console`), com 3 scripts Node (`/tmp/sectest/t1.mjs`, `t2.mjs`, `t3.mjs`) e leitura read-only do Postgres via driver `pg` (o MCP do Postgres está fora: CONNECTION_CLOSED).
- **Vulnerabilities found**: 4 (Critical: 0 | High: 0 | Medium: 2 | Low: 2)
- **Verdict**: **APPROVED** (0 Critical, 0 High). As 2 Medium devem ser corrigidas antes de abrir o app para o público (meta de >200 usuários, multi-grupo).

### Situação dos achados anteriores

| Achado anterior | Status | Evidência |
|---|---|---|
| 🔴 Critical #1: takeover via link pessoal de conta existente | ✅ **Corrigido** | Teste real: add-member com telefone já cadastrado → `token: null`, `url: null`, `name` = nome digitado; regenerar link → 409; troca de link após o dono verificar o telefone → 401; `PATCH /users/me` com sessão `group` → 403 |
| 🟠 Medium #1: corrida nas tentativas de OTP | ✅ **Corrigido** | 9 palpites errados concorrentes → `attempts = 5` no banco (não 9); código correto em seguida → 401 |
| 🟠 Medium #2: `devCode` só dependia de `NODE_ENV` | ✅ **Corrigido** | `ConsoleOtpSender.enabled` exige `development` **e** `OTP_CHANNEL=console`; `selectOtpSender` usa `DisabledOtpSender` (503) para qualquer outro canal e derruba o boot com `console` em produção; `.env.example` agora vem com `NODE_ENV=production` / `OTP_CHANNEL=none`. Specs (20 testes) passando |
| 🟠 Medium #3: sessões não revogáveis | ⚠️ **Parcial**: logout e reivindicação da conta funcionam, mas o novo `/auth/refresh` reabre a falha (ver Medium #1 abaixo) | Logout: token original e token renovado → 401. Dono verifica o telefone → sessão `group` anterior → 401 |
| 🔵 Low #1: enumeração no quick-join | ❌ **Correção ineficaz** (ver Low #1) | Resposta "decoy" vem com `user.id = 0` e JWT `sub: 0` |
| 🔵 Low #2: Swagger em produção | ✅ **Corrigido** | `main.ts:202` só monta `/api/docs` com `NODE_ENV !== 'production'` (hoje responde 200 por estar em dev) |
| 🔵 Low #3: convites/links sem expiração | ✅ **Corrigido** | 30 dias. O link pessoal falha fechado (`expiresAt` nulo = expirado). O convite com `inviteExpiresAt` nulo só ocorre quando o convite está desligado (hash nulo). A migration dá 30 dias às credenciais existentes |

---

## Reviewed Files (with risk classification)

1. 🔥 `backend/src/auth/use-cases/refresh-session.usecase.ts` - renovação de sessão (novo)
2. 🔥 `backend/src/auth/use-cases/logout-all-sessions.usecase.ts` - revogação (novo)
3. 🔥 `backend/src/auth/use-cases/verify-otp.usecase.ts` - reserva atômica de tentativa + `claimAccount`
4. 🔥 `backend/src/auth/use-cases/exchange-personal-link.usecase.ts` / `issue-access-token.usecase.ts` - link pessoal, sessão decoy
5. 🔥 `backend/src/auth/channels/*` - seleção do canal OTP / devCode
6. 🔥 `backend/src/auth/strategies/jwt.strategy.ts`, `guards/*` - validação de `tv`/`lv`, escopo
7. 🔥 `backend/src/modules/groups/use-cases/add-member-by-phone.usecase.ts`, `regenerate-personal-link.usecase.ts`, `quick-join-by-invite.usecase.ts`, `remove-member.usecase.ts`, `list-members.usecase.ts`
8. 🔥 `backend/src/modules/users/users.controller.ts` - `@RequireFullSession()` em `PATCH /users/me`
9. ⚠️ `backend/src/modules/groups/helpers/invite-lookup.helper.ts`, `group-capacity.helper.ts`, `groups.constants.ts`
10. ⚠️ `backend/src/database/migrations/1796096508000-AddExpirationToInvitesAndLinks.ts`
11. ⚠️ `backend/src/main.ts`, `backend/.env.example`
12. ⚠️ `frontend/src/contexts/AuthProvider.tsx`, `services/auth.service.ts`, `services/api.ts` - logout/refresh no cliente
13. ✅ `frontend/src/pages/admin/MembersPage.tsx`, `pages/profile/ProfilePage.tsx` - renderização (React escapa, sem `dangerouslySetInnerHTML`)
14. ✅ DTOs/entities de matches/notifications alterados (só tipos/datas, sem nova superfície)

---

## Findings

### 🔴 Critical (0 found)

Nenhum. O ataque do Critical anterior foi refeito ponta a ponta e falha em todas as etapas (detalhes em "Technical Validations").

---

### 🟡 High (0 found)

Nenhum.

---

### 🟠 Medium (2 found)

#### 1. `/auth/refresh` (TOCTOU) deixa uma sessão roubada sobreviver ao logout-all e à revogação do link pessoal (regressão)
- **Category**: 4.2 Authentication (gestão de sessão) / 4.9 Business Logic
- **File**: `backend/src/auth/use-cases/refresh-session.usecase.ts:24-36`, `backend/src/auth/use-cases/issue-access-token.usecase.ts:25-59`
- **Confidence**: HIGH (>90%), **reproduzido na API real**
- **Data flow**: `POST /auth/refresh` (Bearer antigo) → `JwtStrategy.validate` confere `tv`/`lv` do token contra o banco (ok) → o use-case **relê** `user` e `member` do banco → `issueFullSession`/`issueGroupSession` assinam com `user.tokenVersion` / `member.linkVersion` **atuais**. Se o `logout` (`tokenVersion+1`) ou a regeneração do link (`linkVersion+1`) for confirmado entre a validação e a releitura, o novo token sai **com a versão nova** e continua válido.
- **Exploitability**: quem tem um token roubado (link pessoal repassado no WhatsApp e trocado por sessão, celular emprestado, sessão "group" de quem fez quick-join com o número de outra pessoa) só precisa ficar chamando `/auth/refresh` em loop. Esse endpoint não tem `ThrottlerGuard`. Quando a vítima ou o admin revoga, uma das requisições em voo cai na janela e devolve um token com a versão nova. A renovação é deslizante, então esse token vale para sempre. Resultado medido:
  - logout-all com 25 workers renovando: 111 tokens emitidos, **3 com `tv=2` (pós-logout) e `/auth/me` = 200** depois do logout;
  - regeneração do link pessoal (a ação de revogação do admin): 129 tokens, **6 com `lv=1` e `/auth/me` = 200** depois da revogação.
  
  O mesmo vale para o `claimAccount` (bump de `tv` quando o dono verifica o telefone): quem fez quick-join com o número alheio e fica renovando a sessão continua dentro do grupo depois que o dono real reivindica a conta. Isso reabre o cenário do antigo Medium #3.
- **Violated rule**: objetivo declarado em `logout-all-sessions.usecase.ts` ("Revokes every session") e `regenerate-personal-link.usecase.ts` ("link_version++ kills sessions"); `backend/rules/how-authentication-works.md` (revogação via token version).
- **Impact**: as revogações deixam de funcionar contra um atacante ativo. Fica comprometida a única defesa depois do vazamento de um link ou token: responder pela vítima no grupo, ver nomes e votos e, numa sessão `full`, agir em todos os grupos dela.
- **Fix**: renovar só se as versões do token **ainda** forem as do banco e assinar com as versões do token, não com as relidas:
  ```typescript
  // AuthenticatedUser passa a carregar tokenVersion e linkVersion (preenchidos no JwtStrategy.validate)
  async refreshSession(auth: AuthenticatedUser): Promise<AuthResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: auth.userId } });
    if (!user || !user.active || user.tokenVersion !== auth.tokenVersion)
      throw new UnauthorizedException();
    if (auth.scope === 'full') return this.issueAccessToken.issueFullSession(user);

    const member = await this.memberRepository.findOne({ where: { id: auth.memberId, userId: user.id } });
    if (!member || member.linkVersion !== auth.linkVersion) throw new UnauthorizedException();
    return this.issueAccessToken.issueGroupSession(user, member);
  }
  ```
  Mesmo que a revogação aconteça logo após essa checagem, o token sai com a versão antiga e morre no próximo uso. Para fechar a janela por completo, emita usando `auth.tokenVersion` e `auth.linkVersion` em vez dos valores relidos. Complementar com `@UseGuards(ThrottlerGuard)` em `/auth/refresh` e um teto absoluto de sessão: guardar `iat` original (`oat`) no payload e recusar renovação depois de N dias, para que um link expirado não gere sessões eternas.

#### 2. "Cadastrar jogador por telefone" ainda é um oráculo telefone → existe conta + nome real, e põe a pessoa no grupo sem consentimento (avaliação da observação do dev)
- **Category**: 4.5 Data Exposure / 4.9 Business Logic
- **File**: `backend/src/modules/groups/use-cases/add-member-by-phone.usecase.ts:44-85`, `backend/src/modules/groups/use-cases/list-members.usecase.ts:17-26`, `frontend/src/pages/admin/MembersPage.tsx:66-68`
- **Confidence**: HIGH (>90%), **reproduzido na API real**
- **Data flow**: atacante com sessão `full` cria o próprio grupo (`POST /groups`, até 20) → `POST /groups/:G/members { name: "Nome Digitado", phone: <alvo> }` → resposta com `token: null` (= conta existe; a tela ainda escreve "já tem conta no app") → `GET /groups/:G/members` → `MemberResponseDto.from(m, m.user.name, m.user.phone, isAdmin)` devolve o **nome real** cadastrado pela vítima. No teste, o admin digitou "Nome Digitado" e a lista mostrou `"Vitima Nome Real"`. Depois é só `DELETE /members/:id` e repetir.
- **Exploitability**: não existe throttle em `POST /members` e a remoção libera a vaga (limite de 500 por grupo × 20 grupos não é barreira). Uma única conta varre faixas de números e monta a lista "telefone → nome" de toda a base. Além disso, a vítima vira **membro ativo** do grupo do atacante sem aceitar nada: o grupo aparece em "Meus grupos" e `notify-pending-members` manda lembretes com o nome do grupo e do jogo escolhidos pelo atacante. É um canal de spam e phishing ("Racha – PIX pendente…") de dentro do próprio app.
- **Avaliação da gravidade (pergunta do dev)**: **não** é um risco residual aceitável como está, mas também **não** é Critical nem High. Não dá acesso à conta, nem a votos ou grupos da vítima, nem altera dados dela. O Critical anterior (credencial + troca de nome global) está fechado. O que sobra é (a) divulgação em massa de dado pessoal (nome vinculado ao celular), que a LGPD trata como dado pessoal, e (b) adesão forçada a grupos. A restrição "só se a conta não tiver sido criada por ele" não reduz o risco: o vazamento acontece justamente para contas que **outro** criou ou que a própria vítima criou. O próprio quick-join foi reescrito com "decoy" para impedir essa enumeração, e este endpoint a reabre com mais informação (nome). Por isso: **Medium**.
- **Fix** (escolher um):
  1. **Convite pendente para conta existente** (recomendado): criar `GroupMember` com `status = 'invited'` (fora de listas, votos e notificações) até a pessoa aceitar em "Meus grupos". Enquanto estiver pendente, a lista mostra o **apelido digitado pelo admin**:
     ```typescript
     // add-member-by-phone.usecase.ts
     manager.create(GroupMember, {
       groupId: ctx.groupId, userId: user.id, role: MemberRole.PLAYER,
       status: existing ? MemberStatus.INVITED : MemberStatus.ACTIVE,
       displayName: name,                 // apelido do admin, por grupo
       accessTokenHash: existing ? null : hashToken(token), ...
     });
     // list-members.usecase.ts: nome = m.status === 'invited' ? m.displayName : m.user.name
     // GroupRoleGuard / listas / notify-*: filtrar status = 'active'
     ```
  2. Mínimo aceitável: guardar `displayName` (nome digitado) por membro e usar sempre ele na visão do admin, nunca `user.name` de conta preexistente; `@UseGuards(ThrottlerGuard)` + limite diário de adições por admin; trocar o texto "já tem conta no app" da `MembersPage` por uma mensagem neutra.

---

### 🔵 Low (2 found)

#### 1. Correção da enumeração no quick-join é ineficaz: a resposta "decoy" é distinguível
- **Category**: 4.5 Data Exposure
- **File**: `backend/src/auth/use-cases/issue-access-token.usecase.ts:66-85`, `backend/src/modules/groups/use-cases/quick-join-by-invite.usecase.ts:50-54`
- **Confidence**: HIGH (reproduzido)
- **Detalhe**: o telefone existente recebe `user.id: 0` e um JWT legível com `sub: 0, mid: 0, tv: 0`. O telefone novo recebe id real e `sub` real. O tempo de resposta também difere (8 ms contra 27 ms, porque só o caminho novo abre transação e faz inserts). Basta decodificar o JWT para separar conta existente de inexistente. Usuários excluídos dão um 409 específico em `add-member` ("Não foi possível cadastrar este telefone"), outro oráculo menor. O impacto é baixo (sem o nome; 10 req/min/IP; exige convite válido), e o Medium #2 já entrega mais. Mas a promessa do código ("indistinguishable") não se cumpre.
- **Fix**: não há como esconder com token auto-descritivo. Ou se aceita formalmente o risco (como na arquitetura original) e se remove o decoy, que hoje só complica o fluxo, ou o quick-join passa a **não emitir sessão** e manda o usuário para o OTP: a resposta vira `202 { next: 'verify_phone' }` sempre, e a sessão só sai depois do código.

#### 2. Sessão de grupo renovável indefinidamente, sem relação com a expiração do link
- **Category**: 4.2 Authentication (hardening)
- **File**: `backend/src/auth/use-cases/refresh-session.usecase.ts:32-36`, `frontend/src/contexts/AuthProvider.tsx:69-98`
- **Confidence**: HIGH
- **Detalhe**: o link pessoal expira em 30 dias, mas a sessão `group` obtida com ele é renovada para sempre (o frontend renova ao abrir e a cada 6 h; o backend não checa `accessTokenExpiresAt` nem a idade da sessão original). A expiração do link limita só o link, não o acesso. Sem risco direto enquanto a revogação funcionar (depende da correção do Medium #1).
- **Fix**: claim `oat` (original issued at) preservada na renovação e teto de sessão `group` (ex.: 30 dias), depois do qual exige novo link ou OTP.

---

## Positive Security Practices

- ✅ `add-member` não emite credencial para conta existente e ecoa só o nome digitado na resposta; `regenerate-personal-link` recusa conta verificada **ou** que pertence a outro grupo; `exchange-personal-link` recusa conta verificada e link expirado (falha fechada).
- ✅ `claimAccount`: a primeira prova de posse do telefone incrementa `token_version`, o que derruba sessões de quem chegou antes do dono (confirmado na API).
- ✅ `PATCH /users/me` e `GET/POST /groups` exigem sessão `full` (403 para `group`, confirmado).
- ✅ Reserva atômica da tentativa do OTP (`UPDATE ... WHERE attempts < 5 AND consumed_at IS NULL AND expires_at > now()`), consumo único atômico, OTP com `randomInt` + bcrypt.
- ✅ Canal OTP selecionado por factory; `console` exige opt-in duplo e é proibido no boot em produção; `.env.example` seguro por padrão.
- ✅ Logout revoga todos os tokens (inclusive os renovados) por `token_version`. Remover o membro invalida sessão e link na hora (`link_version+1` + soft delete, numa transação com lock do grupo).
- ✅ Transações novas (`assertGroupHasRoom`/`lockGroup` com `pessimistic_write`) serializam inserções e alterações de papel por grupo: sem estouro do limite nem remoção do último admin por corrida.
- ✅ Token `group` não acessa outro grupo (404); o token decoy é rejeitado no primeiro uso (401).
- ✅ Swagger só fora de produção; convites e links com TTL; tokens via `randomBytes` e guardados só como SHA-256.
- ✅ Frontend: o logout chama `/auth/logout` antes de limpar o storage; nenhum `dangerouslySetInnerHTML`/`innerHTML`/`eval`.

---

## Technical Validations Performed

### API real (`localhost:3000/api/v1`, devmode)
`/tmp/sectest/t1.mjs`:
- `otp/request` devolve `devCode` (esperado: `NODE_ENV=development` + `OTP_CHANNEL=console` no `.env` local).
- Critical anterior: add-member de conta existente → `201 {token:null, url:null, member.name:"Nome Digitado"}`; regenerar link → `409`; telefone novo → link → sessão `group` → `PATCH /users/me` = `403`, `GET /groups` = `403`; o dono verifica por OTP → sessão `group` anterior = `401`, nova troca do link = `401 "Link inválido ou expirado"`.
- Lista de membros (admin) para a conta existente: `name: "Vitima Nome Real"` (Medium #2).
- Quick-join: existente → `user.id 0`, JWT `sub 0`, 8,1 ms; novo → `user.id 32`, `sub 32`, 27,2 ms (Low #1). Token decoy em `/auth/me` = 401.
- Logout: token original e token renovado = 401; refresh com token antigo = 401.
- Remover membro: sessão e link = 401. Token `group` em outro grupo = 404.

`/tmp/sectest/t2.mjs` (corrida do OTP):
- 9 `otp/verify` errados concorrentes → todos 401. No banco: `attempts = 5`, `consumed_at = null`. Código correto depois → 401. **Corrida fechada.**

`/tmp/sectest/t3.mjs` (corridas de revogação):
- 25 workers em `/auth/refresh` + logout no meio: `{tv1: 108, tv2: 3}` emitidos; o token `tv=2` dá `/auth/me` = **200** depois do logout. No banco: `token_version = 2`.
- 25 workers em `/auth/refresh` (sessão `group`) + regeneração do link: `{lv0: 123, lv1: 6}`; o token `lv=1` dá `/auth/me` = **200** depois da revogação (Medium #1).

### Unit tests
- `npx jest src/auth/channels src/auth/use-cases/verify-otp src/auth/use-cases/refresh-session`: 20 testes passando. Cobrem a matriz `NODE_ENV × OTP_CHANNEL` do devCode e o erro de boot com `console` em produção. A config de produção não foi testada na API ao vivo porque exigiria reiniciar o serviço (fora do permitido).

### Database
- MCP do Postgres indisponível. Leitura read-only via `pg` com `POSTGRES_URL` do `.env` (`phone_verifications.attempts`, `users.token_version`). A migration nova adiciona `invite_expires_at` e `access_token_expires_at` e preenche 30 dias para as credenciais existentes.

### Cache/Redis
- Não aplicável (sessões não ficam em cache).

---

## Priority Remediation

1. **[HIGH]** Medium #1: no `/auth/refresh`, comparar `tv`/`lv` do token com o banco e assinar com as versões do token; throttle no endpoint; teto absoluto de sessão.
2. **[HIGH]** Medium #2: membro de conta preexistente entra como convite pendente, com apelido por grupo (nunca o `user.name` real) e sem notificações até aceitar; throttle em `POST /members`.
3. Low #1: decidir sobre o quick-join (aceitar a enumeração e remover o decoy, ou exigir OTP antes de emitir sessão).
4. Low #2: claim `oat` e teto para sessões `group`.

---

## Out of Scope (intentionally excluded)

- `JWT_EXPIRATION=30d` no `backend/.env` local (o `.env.example` versionado usa `3d`): o `.env` não é versionado. Recomenda-se alinhar com o example.
- Throttler em memória e por IP (contornável com vários IPs / sem `trust proxy`): rate limiting/DoS.
- JWT em `localStorage`: padrão do frontend; nenhum XSS encontrado.
- Login CSRF ao abrir um link pessoal com sessão `full` ativa: impacto baixo, confiança < 80%.
- Dependências: SCA.

---

## Conclusion

O ataque bloqueante da rodada anterior foi corrigido de verdade: conta existente não recebe mais credencial nem link, o link é recusado para telefone verificado e para conta de outro grupo, e ações globais exigem sessão `full`. Tudo isso foi confirmado contra a API real. A corrida do OTP, o vazamento do `devCode`, o Swagger e a expiração de credenciais também estão resolvidos. Sem Critical nem High, o veredito é **APPROVED**.

Ficam dois Medium para corrigir antes do lançamento público. (1) O novo `/auth/refresh` tem uma corrida reproduzível que deixa o atacante driblar o logout-all e a revogação do link pessoal, ou seja, anula justamente a revogação introduzida para fechar o antigo Medium #3. (2) O cadastro por telefone continua sendo um oráculo em massa de "telefone → nome real" e coloca qualquer pessoa no grupo de qualquer um sem consentimento. Sobre a observação do dev: esse item **não** deve ser aceito como risco residual; o caminho é o convite pendente com apelido por grupo. A correção de enumeração do quick-join (decoy) não funciona e deve ser refeita ou removida.
