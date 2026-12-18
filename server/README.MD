# Server

API do Grupo Sae: licenciamento dos sistemas Blue, resumo de utilização, API do painel admin e (fase 2) backup. Panorama geral em [`../README.md`](../README.md).

## Stack

NestJS 11, Prisma 7 (adapter `@prisma/adapter-mariadb`), MySQL, TypeScript 5, CommonJS. Mesmas convenções do backend do Blue ERP.

## Setup

```bash
cd server && npm install
cp .env-example .env
npm run prisma:generate && npm run prisma:migrate && npm run prisma:seed
npm run start:dev          # API: /api | Swagger: /docs (só fora de production)
```

Scripts seguem o padrão do Blue ERP (`start:dev`, `prisma:generate`, `prisma:migrate`, `prisma:seed`, build de release). **Fonte de verdade: `package.json`.**

### Variáveis de ambiente

**Fonte de verdade: `.env-example`.** Previstas:

`PORT`, `ENVIRONMENT`, `DATABASE_URL`, `JWT_SECRET` (admin), `CORS_ORIGIN` (origem do front), chave privada de assinatura das licenças (PEM ou caminho de arquivo) e seu `kid`.

Validar na inicialização: a aplicação não sobe com variável obrigatória ausente.

## Gerenciador de banco

CLI em `src/common/scripts/database-manager.ts`, que roda no PC do cliente sem Prisma CLI nem `tsx`. Executar a partir de `server/`:

```bash
npm run build && npm run db
```

- Menu: rodar migrations (cria o banco), criar/atualizar admin, resetar, status, backup, restaurar.
- **Não lê o `.env`:** a conexão é fixa em `db-config.ts` e deve coincidir com o `DATABASE_URL` da API.
- Migrations esperadas em `./migrations` (cópia de `prisma/migrations`), na pasta de execução. Restore espera `./backup.sql` na pasta de execução. Quando o caminho não existe, o erro informa o caminho esperado.
- Registra em `_prisma_migrations` com checksum SHA-256, compatível com o Prisma. Migration com falha anterior bloqueia as seguintes.
- O seed cria/atualiza o usuário `root` e o admin informado no prompt.
- `backups/` e `backup.sql` ficam no `.gitignore`.

## Backup local

Backup do banco às 00h (`America/Sao_Paulo`, `@nestjs/schedule`) e na inicialização, se ainda não houver backup do dia. Mantém os 7 mais recentes em `backups/` (relativo à pasta de execução); a rotação só ocorre depois de um dump concluído. Falha de backup só gera log `error`. Pensado para uma única instância (sem PM2/cluster). A função é a mesma do gerenciador.

## Página de status e log de inicialização

- `GET /api` (`@Public`) retorna HTML com status da API e do banco, versão e uptime. Não expõe caminhos, erros, licenças nem dados da máquina.
- Na inicialização o servidor loga a versão e variáveis de ambiente selecionadas; senhas e segredos aparecem como `***` e o `DATABASE_URL` tem só a senha mascarada.

## Estrutura

```
server/
├── prisma/            # schema.prisma, migrations, seed.ts
├── generated/         # client do Prisma (gerado, não editar)
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── app.controller.ts
    ├── app.service.ts
    ├── common/
    │   ├── database/      # PrismaService, backup-scheduler.service.ts
    │   ├── decorators/    # @Public, @CurrentUser, @Roles
    │   ├── guards/        # JwtAuthGuard, RolesGuard
    │   ├── scripts/       # gerenciador de banco (CLI): migrations, admin, backup, restore
    │   └── utils/         # validation.ts (ValidationMessages, @Transform, validadores), date-utils.ts
    └── modules/
        ├── auth/          # login do admin
        ├── customers/     # CRUD de clientes/licenças (admin)
        ├── licensing/     # rotas dos apps instalados (contrato fixo)
        ├── usage/         # usage-report e resumo de utilização
        └── backup/        # fase 2
```

Dentro de cada módulo: `module`, `controller`, `service`, `dto/` (e `entities/` quando existir).

## Convenções

### Gerais

- Um módulo por domínio. **Sem Repository**: o service usa `PrismaService` direto (`this.prisma.client`).
- Transações com `$transaction`; serviços auxiliares recebem o `tx`.
- Prisma: `provider = "prisma-client"`, `output = "../generated/prisma"`, `moduleFormat = "cjs"`, banco `mysql` (mesmo padrão do Blue ERP). Colunas em `snake_case` via `@map`, tabelas via `@@map`.
- `ValidationPipe` global: `whitelist`, `forbidNonWhitelisted`, `transform`. Campo extra no body = 400.
- Auth: `JwtAuthGuard` e `RolesGuard` globais (`APP_GUARD` no `app.module.ts`, nesta ordem). Toda rota exige token, exceto as marcadas com `@Public()`. Restrição por perfil com `@Roles(...)`; usuário autenticado via `@CurrentUser()`.
- Imports que começam em `src/` ou `generated/` **não levam `.js`** no final. Imports relativos levam `.js`. Com `.js` onde não deve, o build passa mas a aplicação quebra ao subir (`MODULE_NOT_FOUND`) quando o import é de valor.
- Decimal do Prisma é serializado como número nas respostas.
- Mensagens de erro, validação e logs em português do Brasil.

### DTOs

- `class-validator` + `class-transformer` + Swagger. Todo campo com `@ApiProperty`/`@ApiPropertyOptional` (`description`, `example`, e `default`, `minimum`, `maximum` quando existirem).
- Mensagens de validação **sempre** via `ValidationMessages` (funções que recebem o nome do campo com artigo, ex.: `ValidationMessages.IS_INT('A página')`). Não escrever texto de mensagem direto no DTO.
- Limpeza de entrada via funções reutilizáveis de `@Transform`: `trim`, `trimOrNull`, `digits`, `digitsOrNull`, `upperOrNull`. Validadores reutilizáveis: `IsDateOnly`, `IsTimeOnly`.
- DTO de edição (campos opcionais): coluna obrigatória usa `@ValidateIf(notUndefined)`; coluna que aceita `null` usa `@IsOptional` + função `*OrNull`.
- Coluna `Int`: `@IsInt`. Coluna `Decimal`: `@IsNumber` com `maxDecimalPlaces`. Coluna `DateTime`: o DTO recebe texto ISO e o service converte para `Date`.
- Campo que aceita `null`: informar o tipo no Swagger, ex.: `@ApiPropertyOptional({ type: String, nullable: true })`.
- Paginação: `PaginationQueryDto` (`page` padrão 1, mínimo 1; `limit` padrão 10, mínimo 1, máximo 100) e `PaginatedResponseDto<T>` (`data`, `total`, `page`, `limit`, `totalPages`) com o decorator `ApiPaginatedResponse`.
- DTO de resposta: o construtor recebe o model do Prisma e atribui campo a campo. **Não usar `Object.assign(this, model)`.** Segredos nunca entram no DTO.
- Antes de criar validação ou DTO novo, verificar se já existe equivalente compartilhado.

### Logs e actor

- Todo log de ação informa quem fez (`actor`). O controller converte o usuário autenticado em texto e passa ao service. Chamadas internas, sem usuário, usam `SYSTEM_ACTOR = 'sistema'`.
- Formato: `Mensagem (actor=X, id=Y, campos=a,b)`.
- Níveis: `log` para ação concluída; `warn` para decisão do próprio service (registro não encontrado, conflito, validação negada, edição sem alterações, mudança sensível), **antes** do `throw`; `error` só para falha inesperada, via `rethrow`.
- Métodos que escrevem têm `try/catch` terminando em `rethrow(error, contexto)` (só loga como `error` o que não for `HttpException`). Leituras não precisam de `try/catch`.
- Edição: calcular o diff, gravar e logar só campos que mudaram, logar só os **nomes** dos campos. Sem alterações: `warn` e retorno sem gravar.
- **Nunca logar**: senhas, tokens, `licenseKey`, chave privada, conteúdo de backup, dados pessoais de contato.

### Erros

- Exceptions nativas do NestJS com texto em pt-BR (`NotFoundException('Cliente não encontrado')`). Mensagem repetida no mesmo service vira constante no topo do arquivo.
- Não repassar erro técnico (Prisma, banco, disco) ao usuário; propagar e logar como `error`.

## Contrato de compatibilidade (apps já instalados)

**Não alterar sem pedido explícito.** Origem: lado cliente dos apps Blue (`LicenseSystemService`).

### `GET /api/license/:cnpj?licenseKey=<chave>`

- Sem autenticação (`@Public`). Timeout do cliente: 10 s.
- Sucesso: HTTP 200 com `{ "licenseToken": "<jwt>" }`. Resposta sem `licenseToken` é tratada pelo cliente como rejeição.
- Rejeição explícita: HTTP **4xx**, exceto 408 e 429. O cliente limpa o token e bloqueia o sistema.
- 5xx, 408, 429, timeout ou falha de rede: o cliente mantém o token em cache e segue em modo offline (tolerância `maxOfflineDays`). **Nunca devolver 4xx por erro interno ou indisponibilidade**; isso bloquearia o cliente.
- Códigos 4xx exatos usados hoje: confirmar no servidor antigo.

### Token (`licenseToken`)

- JWT **RS256**, `issuer: "blue-pdv-licensing"`, verificado no cliente com a chave pública embutida.
- Claims obrigatórios e numéricos: `companyId`, `licenseValidUntil` (**milissegundos** epoch), `maxOfflineDays`, `iat` e `exp` (**segundos** epoch).
- `cnpj` (string, deve ser igual ao CNPJ da empresa no cliente) e `plan` (`"basic"` | `"pro"`).
- Claim ausente, não numérico ou `plan` diferente de `basic`/`pro`: o cliente descarta o token.
- O cliente ignora `exp` na verificação da assinatura e trata a expiração pelos claims acima.

### Comportamento do cliente que depende do servidor

- Licença vencida (`agora > licenseValidUntil`): o cliente entra em modo offline por `maxOfflineDays` dias contados do vencimento; depois bloqueia.
- Sem conexão com token em cache: tolerância de `maxOfflineDays` dias a partir de `iat`.
- Aviso de vencimento no cliente quando faltam 3 dias ou menos.
- Cliente `Inativa` no painel deve resultar em rejeição (4xx) na consulta. Confirmar o comportamento atual antes de migrar.

### `POST /api/usage-report`

- Sem autenticação (`@Public`). Timeout do cliente: 5 s. O cliente nunca depende da resposta (falha só gera `warn`).
- Body enviado pelos apps: `cnpj`, `licenseKey`, `loginAt` (ISO 8601), `version`, `businessType`, `usage` (objeto `{ nomeDaTabela: númeroDeLinhas }`).
- Autenticar o envio pelo par `cnpj` + `licenseKey`.
- Responder 5xx apenas em falha real do servidor: o cliente tenta de novo no mesmo dia nesse caso e não tenta de novo em 4xx.

### Chaves

- A chave privada atual não pode mudar sem nova versão dos apps. Chave nova só entra com `kid` e com os apps aceitando mais de uma chave pública.
- Chave privada somente no ambiente do servidor. Nunca no repositório.

## Modelo de dados (inicial)

Derivado do painel atual ("Gestão de Licenças") e do `usage-report`. **A fonte de verdade é `prisma/schema.prisma`**; alinhar este trecho depois de criado.

| Entidade      | Campos principais                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Customer`    | `id`, `name`, `cnpj` (único), `plan` (`basic` \| `pro`), `licenseKey`, `validUntil`, `maxOfflineDays`, `active`, `isTest`, `contactName?`, `phone?`, `email?`, `notes?`, timestamps |
| `UsageReport` | `id`, `customerId`, `loginAt`, `version`, `businessType`, `usage` (JSON), `receivedAt`                                                                            |
| `AdminUser` | `id`, `email` (único), `passwordHash`, `role` (enum `Role`, hoje só `admin`), `active`, timestamps |

Observações:

- O painel tem "Copiar chave": a `licenseKey` precisa ser recuperável (não apenas hash).
- Em aberto: guardar só o último `usage-report` por cliente ou histórico. `UsageReport` ainda não está no schema.
- CNPJ guardado só com dígitos e formatado na resposta.

## API do admin (`/api/admin/*`)

Autenticada (`JwtAuthGuard` + `RolesGuard`), separada das rotas públicas do licenciamento.

- `auth`: `POST /api/auth/login` (`@Public`) com `email` e `password`; retorna `accessToken`.
- `customers`: listar com busca, filtros (status, plano, "vence em N dias", teste) e ordenação; criar; editar; **renovar** (+30 dias, +1 ano); **inativar/reativar** (sem exclusão definitiva por padrão); marcar como teste.
- Resumo para os cards: total, ativos, vencendo em até 7 dias, vencidos, inativos.
- Utilização por cliente: último uso, versão, tipo de negócio e contagens do último `usage-report`.

### Situação calculada da licença

Calculada no servidor a partir de `active`, `validUntil` e `maxOfflineDays`:
`inativa` · `ativa` · `vence em até 7 dias` · `vencida em tolerância` · `vencida bloqueada`.

## Segurança do admin

Senha com bcrypt (`bcryptjs`). JWT enviado em `Authorization: Bearer`, com expiração de 1 dia. Payload: `sub`, `email`, `role`. Login limitado a 5 tentativas por minuto (`@nestjs/throttler`, apenas nessa rota). Mensagem única para usuário inexistente, inativo ou senha inválida. 2FA (TOTP) em aberto.

## Backup centralizado (fase 2)

Sem desenho fechado. Direção discutida, **não implementar sem confirmação**:

- Módulo e rotas separados do licenciamento. Falha de backup nunca afeta a validação de licença.
- Dump compactado e criptografado no cliente, enviado depois de autorização do servidor de licenças (token curto), para a máquina própria via túnel Cloudflare.
- Retenção dos últimos N por cliente, segunda cópia fora da máquina, restore testado antes de ampliar.
- Os dumps contêm dados sensíveis (hashes de senha, `certificatePassword`, XMLs fiscais, dados de clientes finais): LGPD.

## Pontos de atenção

1. Contrato de compatibilidade acima: qualquer mudança em rotas públicas exige testar com um app Blue real em versão antiga.
2. 4xx = rejeição; 5xx/timeout = indisponibilidade. Não inverter.
3. Datas do token: `licenseValidUntil` em milissegundos, `iat`/`exp` em segundos.
4. Testes: ainda inexistentes. Cobrir primeiro o módulo `licensing` (geração e claims do token, códigos HTTP).
5. Hospedagem ainda não definida (ver README da raiz). Em ambientes serverless, jobs agendados e disco persistente não funcionam.
