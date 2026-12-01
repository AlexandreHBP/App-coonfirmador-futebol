# Instalar os arquétipos de frontend e backend

**Card:** f6a39609-e366-41c4-92a0-978019b36388 ("Hello World")
**Prioridade:** Alta
**Fonte:** pedido do usuário + respostas do formulário de descoberta (a descrição do card está vazia).

## Pedido original
"Instale os arquétipos do frontend e backend"

## Respostas do usuário
- **Motivo:** começar um projeto novo do zero.
- **Urgência:** alta.
- **Partes a instalar:** frontend (parte visual) e backend (parte interna).
- **Arquétipos específicos:** o usuário não tem nenhum em mente. Pediu que a equipe escolha os padrões do projeto.
- **Quem vai usar depois:** equipe de desenvolvimento, o próprio usuário (acompanhando o resultado) e clientes/usuários finais.

## Requisitos derivados
- RF01: o projeto deve ter uma estrutura-base de frontend pronta para começar a construir telas.
- RF02: o projeto deve ter uma estrutura-base de backend pronta para começar a construir regras e acesso a dados.
- RF03: frontend e backend devem rodar juntos no ambiente de desenvolvimento via `devmode`.
- RF04: o usuário deve conseguir ver algo funcionando (por exemplo, uma tela inicial simples "Hello World" ligada ao backend).

## Contexto do ambiente (já verificado)
- /workspace está vazio, sem código e sem `.rules/`.
- Não há repositório git.
- Bancos disponíveis: PostgreSQL e MySQL (variáveis de ambiente). O postgres MCP falhou ao conectar.
- `devmode` existe, mas não tem `devmode.json` em /tmp/.devmode (a configuração precisa ser criada).
- Existe a skill `frontend-design` em `.claude/skills`.

## Decisões pendentes / premissas
- Tecnologias não foram definidas pelo usuário. O arquiteto deve escolher padrões comuns e simples e justificar.
- Interpretação conservadora: "instalar arquétipos" = criar a estrutura-base mínima e funcional de frontend e backend, sem funcionalidades de negócio.
