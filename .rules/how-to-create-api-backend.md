# API
Prefixo global `api`; versão na rota (`@Controller('v1/hello')` -> `/api/v1/hello`); health fora da versão (`/api/health`). Controllers com `@ApiTags`/`@ApiOkResponse`; Swagger em `/api/docs`. `ValidationPipe` global (whitelist, transform). Erros no formato padrão do Nest. CORS desligado (frontend usa proxy). No e2e, aplicar `app.setGlobalPrefix('api')`.
