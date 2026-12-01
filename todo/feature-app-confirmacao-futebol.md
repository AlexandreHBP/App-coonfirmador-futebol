# Aplicativo de Confirmação de Futebol

**Card:** f6a39609-e366-41c4-92a0-978019b36388
**Prioridade:** Alta
**Fonte dos requisitos:** documento "Requisitos - Aplicativo de Confirmação de Futebol" no card (descriptionId 13398) + imagens do usuário. O formulário de perguntas pendentes NÃO foi respondido; as premissas abaixo são a interpretação conservadora.

## Resumo
App para confirmar presença no racha (futebol entre amigos), substituindo a enquete do WhatsApp "Jogo às 20h30" com as opções: Vou jogar, Vou levar 1 avulso, Vou levar 2 avulsos, Goleiro 1, Goleiro 2, Não vou jogar, e "Mostrar votos" (ver quem votou em cada opção).

## Requisitos funcionais
- RF01 (Must) Administrador: define/ajusta dia e horário do jogo; adiciona e remove jogadores do grupo; vê a lista completa de confirmações.
- RF02 (Must) Jogador: apenas confirma "vou jogar" ou "não vou jogar" e informa quantos avulsos (convidados) leva (0, 1, 2 ou mais).
- RF03 (Must) Goleiros: vagas "Goleiro 1" e "Goleiro 2", cada uma com confirmação própria e mostrando quem ocupa.
- RF04 (Must) Resumo: totais (vão jogar, avulsos, total de presentes = jogadores + avulsos, goleiros, não vão) e lista de quem escolheu cada opção.
- RF05 (Must) Perfis: administrador x jogador; jogador não acessa funções de administrador.

## Critérios de aceitação
- Jogador escolhe "Vou jogar": total de confirmados +1 imediatamente.
- Jogador com 2 avulsos: total de presentes +3.
- Administrador altera horário: jogadores veem o novo horário.
- Goleiro 1 ocupado: aparece como ocupado e mostra quem é.
- Jogador comum não consegue executar ações de administrador (negado no backend, não só escondido na tela).

## Decisões do usuário (formulário respondido em 2026-12-01; prevalecem sobre qualquer premissa anterior)
- **Entrada dos jogadores:** DOIS caminhos aceitos: (a) link de convite enviado pelo administrador (ex.: pelo WhatsApp), em que o jogador entra sem criar senha complicada; e (b) cadastro/entrada com número de telefone celular, parecido com o WhatsApp. O arquiteto deve propor como combinar os dois de forma simples e segura, respeitando as regras de autenticação dos arquétipos (ex.: login por telefone com código de verificação; custo/canal do envio do código é decisão pendente).
- **Escala:** mais de 200 usuários, objetivo de atingir MUITAS pessoas (o racha do WhatsApp é só um exemplo). O app é multi-grupo: qualquer pessoa cria seu grupo/racha (vira administradora dele), convida jogadores; cada grupo tem jogos, jogadores e confirmações isolados; uma pessoa pode participar de vários grupos (admin em uns, jogador em outros). Autorização por grupo; admin não é global.
- **Vagas:** sem limite de vagas (qualquer quantidade).
- **Alterar resposta:** o jogador pode mudar a resposta até um prazo antes do jogo (o administrador define o prazo ao criar o jogo; padrão sugerido: 2 horas antes, decisão a confirmar). Após o prazo, só o administrador altera.
- **Jogos:** NÃO são recorrentes; o administrador cria cada jogo (data, horário, local opcional, prazo de confirmação). Grupo tem jogo ativo + histórico.
- **Avisos (obrigatórios):** (1) lembrete para quem ainda não respondeu; (2) aviso quando o horário do jogo mudar. Canal de envio NÃO definido pelo usuário (decisão pendente): o arquiteto deve propor o mais simples (ex.: notificação dentro do app + opção de push/e-mail/WhatsApp para fase seguinte), isolando o envio atrás de uma interface para trocar o canal depois. Lembretes exigem agendamento (ver regras de scheduler dos arquétipos, se o Redis estiver disponível).

## Premissas adicionais
- Interface em português, pensada para celular.
- Até o horário do jogo o administrador pode ajustar tudo.

## Contexto técnico
- Os arquétipos oficiais (backend NestJS com `backend/rules/`, frontend Vite/React em `frontend/frontend/` com `rules/`, e `site/` Next.js) já foram instalados em /workspace pelo usuário. Eles SUBSTITUÍRAM o Hello World anterior (git mostra arquivos removidos). Seguir as regras desses arquétipos, não as de `.rules/`.
- A estrutura instalada tem anomalias (frontend aninhado em `frontend/frontend`, pasta `__MACOSX`, `backend/tsconfig.build.json` sendo lido mas ausente → backend caiu). O arquiteto deve diagnosticar e definir como organizar.
- devmode: serviços `backend` (porta 3000) e `frontend` (porta 5173) já configurados pelo usuário em /tmp/.devmode/devmode.json (workdirs /workspace/backend e /workspace/frontend). O backend está "dead" atualmente.
- Banco: PostgreSQL (POSTGRES_URL) é o padrão dos arquétipos (TypeORM + migrations); o servidor postgres MCP não conectou, mas a porta responde.
- Repositório git já inicializado com remoto `origin` (GIT_SSH_URL); branch main.
