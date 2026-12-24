# Server

API do Grupo Sae: licenciamento dos sistemas Blue, resumo de utilização, API do painel admin e (etapa 2) backup centralizado. Panorama geral em [`../README.md`](../README.md).

## Stack

NestJS 11, Prisma 7 (adapter `@prisma/adapter-mariadb`), MySQL, TypeScript 5, CommonJS. Mesmas convenções do backend do Blue ERP.

## Setup

```bash
cd server && npm install
cp .env-example .env
npm run prisma:generate && npm run prisma:migrate
npm run start:dev          # API: /api | Swagger: /docs (só fora de production)
```

Scripts disponíveis seguem o padrão do Blue ERP (`start:dev`, `prisma:generate`, `prisma:migrate`, build de release). **Fonte de verdade: `package.json`.**

O gerenciador de banco é compilado junto com o servidor e executado diretamente pelo arquivo gerado.

### Variáveis de ambiente

**Fonte de verdade: `.env-example`.** Previstas:

`PORT`, `ENVIRONMENT`, `DATABASE_URL`, `CORS_ORIGIN` (origem do front), `LICENSE_PRIVATE_KEY` (conteúdo PEM, não caminho de arquivo), `LICENSE_KEY_ID`, `BACKUP_DIR` (backups dos clientes) e `UPLOAD_DIR` (logos, imagens e instaladores dos sistemas).

Validar na inicialização: a aplicação não sobe com variável obrigatória ausente.

## Configuração

- `trust proxy "loopback"` em `main.ts`: pressupõe o túnel Cloudflare na mesma máquina (ou reverse proxy local) para que o limitador por IP use o IP real do cliente.
- CORS usa a origem definida em `CORS_ORIGIN`.
- O prefixo global da API é `/api`; Swagger fica em `/docs` fora de production.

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
    ├── common/
    │   ├── database/      # PrismaService, backup-scheduler.service.ts
    │   ├── decorators/    # @Public, @CurrentUser, @Roles
    │   ├── guards/        # JwtAuthGuard, RolesGuard
    │   ├── scripts/       # gerenciador de banco (CLI): migrations, admin, backup, restore
    │   └── utils/         # validation.ts, date-utils.ts, cnpj.ts, license-key.ts, logging.ts
    └── modules/
        ├── auth/          # login do admin
        ├── customers/     # CRUD de clientes/licenças (admin), license-status.ts, license-pricing.ts
        ├── licensing/     # rotas dos apps instalados (contrato fixo) + usage-report
        ├── systems/       # sistemas, imagens, logos, instaladores, planos e tipos de empresa
        └── backup/        # etapa 2: backup centralizado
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

## Contrato de licenciamento

Sem retrocompatibilidade com o servidor antigo (Vercel). Ele continua no ar até todos os clientes migrarem; os dois não compartilham dados. Não há migração: os clientes são cadastrados de novo no painel, com chave nova. Este contrato vale para a versão do ERP que usa este servidor.

**Regras**

- Licença inativa é bloqueada na hora, sem tolerância (efetivo quando o app consulta o servidor).
- Pode ficar offline até a licença vencer. Depois do vencimento há tolerância de `graceDays` dias; passado esse prazo, bloqueia.
- O cliente avisa 3 dias antes do vencimento e avisa depois de vencida.
- Só `401` e `403` são rejeição explícita: o cliente limpa o token e bloqueia.
- Qualquer outra situação (sem internet, servidor fora, 404 de rota ou host, 400, 408, 429, 5xx, timeout, resposta sem token) é falha de comunicação: o cliente segue a validade do token salvo. **Nunca devolver 401/403 por erro interno.**

**`POST /api/license`** (`@Public`)

- Body: `{ cnpj, licenseKey }`, com `cnpj` só dígitos. A chave vai no body, nunca na URL.
- `200 { licenseToken }` para licença ativa, inclusive vencida ou em tolerância (o cliente decide pelos claims).
- `401`: CNPJ inexistente ou chave inválida, com a mesma resposta nos dois casos (não permite descobrir CNPJs).
- `403`: licença inativa, só informado quando CNPJ e chave estão corretos.
- A `licenseKey` identifica o sistema. As regras de 401 e 403 passam a valer para a licença (par cliente + sistema).

**Token (`licenseToken`)**

- JWT RS256 com `kid` no header. Claims: `cnpj` (só dígitos), `system` (code do sistema), `plan` (nome livre do `SystemPlan`), `businessType` (código do tipo de empresa ou `null`), `modules` (módulos efetivos da licença, incluindo `/fiscal` quando contratado), `validUntil` (ms epoch, fim do dia em `America/Sao_Paulo`), `blockAt` (ms epoch, `validUntil` + `graceDays`) e `iat` (segundos). Sem `exp`, `companyId` nem `maxOfflineDays`.
- O ERP deve validar o claim `system` para recusar chave de outro sistema.
- O cliente verifica com a chave pública embutida, escolhida pelo `kid` (aceita mais de uma). Bloqueia se `agora < iat` (relógio voltado).
- Estados no cliente, com a mesma regra online e offline: `active`, `expiring`, `grace`, `blocked`.
- Calculado em `modules/customers/license-status.ts` (`getLicenseStatus`, `getBlockAt`), reaproveitado pelo licenciamento.

**Chaves:** par RS256 novo (não reutilizar o do servidor antigo). Chave privada somente no ambiente do servidor, nunca no repositório.

**`POST /api/usage-report`** (`@Public`)

- Body: `cnpj`, `licenseKey`, `loginAt` (ISO 8601), `version`, `businessType`, `usage` (objeto `{ nomeDaTabela: number }`, quantidade de registros — inteiro ≥ 0; 0 = não utilizada).
- Autentica por `cnpj` + `licenseKey` (inválido: `401`). **Aceita também licenças inativas**, para saber quem está tentando voltar.
- Guarda só o último envio **por licença** (upsert), com `receivedAt` do servidor.
- A métrica de utilização (proporção de tabelas com registros) é calculada na leitura, a partir do `usage` bruto.
- O cliente nunca depende da resposta (timeout de 5 s). `5xx` só em falha real do servidor.

## Modelo de dados

A fonte de verdade é `prisma/schema.prisma`.

| Entidade | Campos principais |
|---|---|
| `Customer` | `id`, `name`, `cnpj` (único, 14 dígitos), `contactName?`, `phone?`, `email?`, `notes?`, timestamps |
| `System` | `id`, `code` (único, minúsculo, imutável, `^[a-z0-9-]+$`, máx 50), `name`, `logoFile?`, `tagline`, `summary`, `description`, `features`, `installSteps`, `moduleCatalog`, `ctaUrl`, `published`, `sortOrder`, `active`, timestamps |
| `SystemImage` | `id`, `systemId`, `fileName` (único), `alt`, `sortOrder`, `isCover`, `createdAt` |
| `SystemInstaller` | `id`, `systemId`, `name`, `storedName`, `version?`, `size`, `sha256`, timestamps |
| `SystemBusinessType` | `id`, `systemId`, `code` (único por sistema), `name`, `active`, timestamps |
| `SystemPlan` | `id`, `systemId`, `name` (único por sistema), `businessTypeId?`, `price`, `modules`, `active`, timestamps |
| `License` | `id`, `customerId`, `systemId`, `planId`, `fiscal`, `fiscalPrice`, `customPrice?`, `customModules?`, `licenseKey` (única), `validUntil`, `graceDays`, `active`, timestamps |
| `UsageReport` | `id`, `licenseId` (único), `loginAt`, `version`, `businessType`, `usage` (JSON), `receivedAt` |
| `AdminUser` | `id`, `email` (único), `passwordHash`, `role` (enum `Role`, hoje só `admin`), `active`, timestamps |

Observações:

- `licenseKey` no formato `XXXXX-XXXXX-XXXXX-XXXXX`, sempre gerada pelo servidor e recuperável. Nenhum DTO aceita `licenseKey`.
- `validUntil` guarda o instante do fim do dia em `America/Sao_Paulo` (UTC-3 fixo). As respostas da API trazem `AAAA-MM-DD`.
- CNPJ guardado só com dígitos, validado só pelo tamanho (14), e formatado na resposta.
- Cada cliente tem pelo menos uma licença. No máximo uma licença por par cliente + sistema.
- Cada licença pertence a um plano ativo do mesmo sistema no momento da criação ou alteração.
- Os módulos do plano não incluem `/fiscal`; o módulo fiscal é controlado pelo adicional da licença.
- `customPrice` e `customModules` permitem negociação por licença; quando ausentes, são usados o preço e os módulos do plano.
- Renovar, inativar e reativar agem sobre a licença.
- Situação calculada, filtros e cards de resumo baseiam-se nas licenças.

## API do admin (`/api/auth`, `/api/customers`, `/api/systems`, `/api/licenses`)

Autenticada (`JwtAuthGuard` + `RolesGuard`), separada das rotas públicas do licenciamento.

- `auth`: `POST /api/auth/login` (`@Public`) com `email` e `password`; retorna `accessToken`.
- `systems`:
  - `GET /api/systems`: listar (paginação, busca por code/name, filtro active).
  - `GET /api/systems/:id`: buscar sistema.
  - `POST /api/systems`: criar (`code`, `name`; `code` único, minúsculo, imutável, `^[a-z0-9-]+$`, máx 50).
  - `PATCH /api/systems/:id`: editar (`name`, `active`, `tagline`, `summary`, `description`, `features`, `installSteps`, `moduleCatalog`, `ctaUrl`, `published`, `sortOrder`).
  - `DELETE /api/systems/:id`: excluir (somente sem licenças).
  - Logo: `PUT /api/systems/:id/logo` e `DELETE /api/systems/:id/logo`, multipart com imagem JPG, PNG ou WebP de até 2 MB.
  - Imagens: `POST /api/systems/:id/images` (multipart `file` + `alt`, JPG/PNG/WebP até 2 MB, `sortOrder?`, `isCover?`), `PATCH /api/systems/:id/images/:imageId` e `DELETE /api/systems/:id/images/:imageId`.
  - Instaladores: `GET /api/systems/:id/installers`, `POST /api/systems/:id/installers` (arquivo `.zip` válido até 95 MB; `version?`; mesmo nome substitui), `GET /api/systems/:id/installers/:installerId/download` e `DELETE /api/systems/:id/installers/:installerId`.
  - Planos: `GET` e `POST /api/systems/:id/plans`, `PATCH` e `DELETE /api/systems/:id/plans/:planId`. Planos têm nome, tipo de empresa opcional, preço, módulos e situação ativa.
  - Tipos de empresa: `GET` e `POST /api/systems/:id/business-types`, `PATCH` e `DELETE /api/systems/:id/business-types/:typeId`.
- `customers`:
  - `GET /api/customers`: paginação, `search` (nome ou CNPJ), `systemId`, `status`, `planId`, `expiresInDays`, `sortBy` (`name`, `validUntil` — vencimento mais próximo entre as ativas —, `createdAt`) e `order`. Filtros atendidos pela mesma licença.
  - `GET /api/customers/summary`, `GET /api/customers/:id`, `POST /api/customers`, `PATCH /api/customers/:id`.
  - `POST /api/customers` recebe `licenses[]` (mínimo 1, uma por sistema); cada item exige `systemId`, `planId`, validade e pode receber `fiscal`, `fiscalPrice`, `customPrice`, `customModules` e `graceDays`. `PATCH` altera apenas dados do cliente.
  - `POST /api/customers/:id/licenses`: adicionar licença ao cliente.
  - `DELETE /api/customers/:id`: excluir (somente com todas as licenças inativas; apaga licenças e utilização).
- `licenses`:
  - `PATCH /api/licenses/:id`: editar `planId`, `fiscal`, `fiscalPrice`, `customPrice`, `customModules`, `validUntil` e `graceDays`.
  - `POST /api/licenses/:id/renew`: mesmo dia do mês seguinte, a partir do vencimento atual.
  - `POST /api/licenses/:id/inactivate` e `/reactivate`.
  - `GET /api/licenses/:id/usage`: utilização da licença (último envio).
  - `DELETE /api/licenses/:id`: excluir (somente inativa e não sendo a única do cliente; apaga a utilização).
- Resumo para os cards: total, ativos (inclui os `expiring`), `expiring`, `expired` (`grace` + `blocked`) e `inactive` — **contam licenças**.
- Utilização por licença: último uso, versão, tipo de negócio e tabelas com registros do último `usage-report`.
- Lista de clientes: mostrar os sistemas e a situação de cada licença.
- Sistema inativo: não aceita novas licenças e não bloqueia as existentes.

### Situação calculada da licença

Calculada no servidor (`modules/customers/license-status.ts`) a partir de `active`, `validUntil` e `graceDays`: `inactive`, `active`, `expiring` (vence em até 7 dias), `grace` (vencida, dentro dos `graceDays`) e `blocked`. `daysRemaining` traz os dias de calendário até o vencimento (`active`/`expiring`) ou até o bloqueio (`grace`); 0 é o último dia. O resumo dos cards traz `total`, `active` (inclui os `expiring`), `expiring`, `expired` (`grace` + `blocked`) e `inactive` — baseados nas licenças.

## Segurança do admin

Senha com bcrypt (`bcryptjs`). JWT enviado em `Authorization: Bearer`, com expiração de 1 dia. Payload: `sub`, `email`, `role`. Login limitado a 5 tentativas por minuto (`@nestjs/throttler`, apenas nessa rota). Mensagem única para usuário inexistente, inativo ou senha inválida. 2FA (TOTP) em aberto.

## Backup centralizado (etapa 2)

Substitui a seção anterior "Backup centralizado (fase 2)". Nesta etapa, somente o `server/`. O módulo de envio ainda não existe no ERP.

- Armazenamento em `BACKUP_DIR` (pasta por licença, sem tabela no banco).
- `POST /api/backups`, `multipart/form-data`: `cnpj`, `licenseKey` e arquivo.
- Upload direto na API NestJS, pelo túnel Cloudflare, em máquina própria.
- Aceita licença vencida, mas **ativa** (`active = true`).
- Somente o SQL do banco (`.sql.gz.enc`), máximo 10 MB. XML é responsabilidade do cliente.
- Nome: `<nome-do-cliente>_<system>_AAAA-MM-DD.sql.gz.enc`, separado por cliente e sistema.
- Retém 3 por licença; segundo envio no mesmo dia substitui o anterior.
- Throttle: 5 requisições por minuto por IP. `trust proxy` está configurado como `loopback`.
- Códigos de resposta: `201`, `400`, `401`, `403`, `413`, `429`.
- Criptografia no app: compacta, cifra com AES-256-GCM e cifra a chave AES com RSA pública. A chave privada fica fora do servidor.
- **Em aberto:** formato interno do arquivo cifrado.
- Download somente por admin: `GET /api/licenses/:id/backups` e `GET /api/licenses/:id/backups/:fileName` (StreamableFile).
- Excluir cliente ou licença **não apaga** os arquivos de backup.
- Falha de backup nunca afeta a validação de licença.
- Os dumps contêm dados sensíveis (hashes de senha, `certificatePassword`, XMLs fiscais, dados de clientes finais): LGPD.

## Páginas de venda (etapa 3)

Implementadas na API pública (`@Public()`):

- `GET /api/public/products`: lista sistemas com `published = true` e `active = true`, ordenados por `sortOrder`, `name`. Retorna `code`, `name`, `tagline`, `summary`, `description`, `ctaUrl`, `features[]`, `logoUrl`, `startingPrice` (menor preço entre planos ativos, ou `null`) e `images[]` (url, alt, sortOrder, isCover).
- `GET /api/public/products/:code`: detalhe do produto publicado com os mesmos campos.
- `GET /api/public/images/:fileName`: serve logo ou imagem (Cache-Control 1 ano, imutável). Acessível mesmo se o sistema não estiver publicado.

Campos públicos do sistema: `code`, `name`, `tagline`, `summary`, `description`, `ctaUrl`, `features`, `logoUrl`, `startingPrice` e `images[]`. Planos, tipos de empresa, catálogo de módulos e preços individuais de licença não são expostos.

## Pontos de atenção

1. Qualquer mudança nas rotas públicas do licenciamento exige testar com o ERP atualizado.
2. Só `401` e `403` bloqueiam o cliente. Qualquer outro erro nunca deve bloquear.
3. Datas do token: `validUntil` e `blockAt` em milissegundos, `iat` em segundos.
4. Testes: ainda inexistentes. Cobrir primeiro o módulo `licensing` (geração e claims do token, códigos HTTP) e `license-status.ts` (fronteiras do dia, tolerância).
5. O servidor pressupõe túnel Cloudflare em máquina própria; hospedagem definitiva e topologia de publicação ainda precisam ser definidas.

## Decisões em aberto

Não assumir nenhuma destas; perguntar antes.

- Formato interno do arquivo cifrado.
- Hospedagem definitiva e se o Nest servirá o build do `web/`.
- Domínio do servidor de licenças.
