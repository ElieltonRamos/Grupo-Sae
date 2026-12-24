# Contexto: Grupo Sae (24/12/2026)

Ler junto: `README.md`, `server/README.md`, `web/README.md` e `server/prisma/schema.prisma`.
Onde os READMEs divergirem deste arquivo, este vale.

## 1. O projeto
Monorepo (workspaces `server` e `web`):
1. Site institucional do Grupo Sae (Sae Consultoria e Blue Tech Informática).
2. Servidor de licenças dos sistemas Blue (ERP, PDV, Clinic, Media, Academy).
3. Painel admin de sistemas, planos, clientes e licenças.

Substitui o repositório `Sae-Consultoria` e o servidor de licenças na Vercel (fica no ar até os clientes migrarem).
Stack: NestJS 11, Prisma 7 (adapter MariaDB), MySQL; Angular 22 (standalone, signals), Tailwind 4.

## 2. Como trabalhar
- Usuário é desenvolvedor: ser objetivo, não presumir, perguntar em caso de dúvida, focar no código.
- Um assistente de chat prepara os blocos; o usuário repassa a um agente Claude Code no terminal.
- O agente **só modifica arquivos**: não executa comandos, build nem migration, não devolve conteúdo. Ao terminar, lista os arquivos alterados. Deixar isso explícito em cada bloco.
- O usuário executa tudo manualmente e anexa ao chat os arquivos pedidos. Pedir antes de codar; não inventar imports.
- Relatos do agente sobre build ou teste não valem como confirmação.

## 3. Ambiente
- Node 24.24.0 (nvm). Server: porta 3006, prefixo `/api`, Swagger `/docs`. Web: 4200 com `proxy.conf.json`.
- `cd server && npm run start:dev` | `cd web && npm start`
- Publicação: túnel Cloudflare em máquina própria (upload até 100 MB), `trust proxy: 'loopback'`.
- Variáveis: `.env-example` (inclui `BACKUP_DIR`, `UPLOAD_DIR`).

## 4. Decisões
### Licenciamento
- Sem retrocompatibilidade e sem migração de dados; clientes recadastrados com chave nova.
- Licença inativa bloqueia sem tolerância; vencida tem `graceDays` (padrão 5); vence no fim do dia em America/Sao_Paulo.
- Só `401`/`403` bloqueiam o cliente.
- Renovação: +1 mês a partir do vencimento antigo. `licenseKey` sempre gerada pelo server.
- Sem licença de teste especial (`isTest` removido).

### Planos
- Planos por sistema substituíram o enum `basic`/`pro`.
- Licença: plano, fiscal como adicional (padrão R$ 80), preço e módulos negociados opcionais.
- `/fiscal` nunca entra no plano.
- Tipos de empresa removidos dos planos; o ERP vai se adaptar.

### Site público
- Mostrar o menor preço entre os planos ativos como "A partir de R$ X/mês", sem fiscal nem preço negociado.
- `/tecnologia` e `/tecnologia/:code` em CSR, alimentadas pela API.
- Sistema aparece só se publicado **e** ativo.
- Não inventar conteúdo institucional (`TODO: conteúdo`).

### Admin e visual
- Token em `localStorage` (decisão do usuário).
- Lista + ficha, não tabela + modal. Simples, sem cara de "vibecoded".
- Textos curtos que explicam a lógica do preenchimento; sem repetição; ativo e excluir discretos.

## 5. Regras de código
- Server: sem Repository, service usa `PrismaService`; DTOs com `@ApiProperty` e `ValidationMessages`; logs com `actor`; nunca logar chave, token, senha ou dados de contato. Imports relativos com `.js`; `src/` e `generated/`, sem.
- Web: `inject(HttpClient)`, `signal()` local, formulários reativos, cores só pelos tokens de `styles.css`, pt-BR.
- Situação da licença é calculada no server; o web não recalcula.

## 6. Estrutura
```
server/src/modules/: auth, systems (inclui planos e rota pública),
                     customers (license-status.ts, license-pricing.ts), licensing, backup
web/src/app/
├── core/  shared/
├── site/            # pages, services, types, utils
└── admin/
    ├── admin.routes.ts   # clientes (inicial), sistemas, login
    ├── layout/
    └── features/
        ├── systems/      # components, pages, services (systems, plans), types
        └── customers/    # components, pages, services, types, utils
```

## 7. API do admin
- `POST /auth/login`
- `/systems` CRUD; `:id/logo`, `:id/images` (2 MB), `:id/installers` (.zip 95 MB); `:id/plans`
- `/customers`: listar (`search`, `systemId`, `status`, `planId`, `expiresInDays`, `sortBy`, `order`), `summary`, `:id`, criar (com `licenses[]`), editar, excluir, `POST :id/licenses`
- `/licenses/:id`: `PATCH`, `DELETE`, `renew`, `inactivate`, `reactivate`, `usage`
- Excluir: sistema sem licenças; cliente com todas inativas; licença inativa e não única.

## 8. Estado
**Confirmado:** login, layout, abas Geral e Página do site, aba Planos (versão inicial), página `/tecnologia` consumindo a API com sistema publicado, Clientes e licenças, Imagens, Instalação, download de backups e remoção dos tipos de empresa.

**Enviado ao agente, sem confirmação:**
- Melhoria da aba Planos (passos numerados, textos explicativos, código sugerido pelo nome, sem módulos vazios duplicados).
- Prompt para atualizar os três READMEs.

## 9. Próximos passos
1. Testes do licenciamento.
2. Conteúdo institucional (depende dos textos do usuário). 

Limitação conhecida: o seletor de sistemas na tela de Clientes carrega só os 20 primeiros.

Limitação conhecida: o seletor de sistemas na tela de Clientes carrega só os 20 primeiros.

## 10. Em aberto (perguntar antes)
- Validar `modules`/`customModules` contra o `moduleCatalog`.
- "A partir de" por tipo de empresa.
- ERP: nova URL e chave pública, claims `system`, `plan`, `modules`; envio do backup cifrado (formato não confirmado).
- Antes de produção: trocar a senha root fixa do seed, chaves definitivas, domínio.
- Testes automatizados (`licensing`, `license-status.ts`).
- 2FA e canal de contato do site.

## Ao retomar
- Último commit considerado: <hash>
- Tarefa atual: testar a tela de Clientes e licenças
- Arquivos a anexar para ela: <lista ou erro do build>

## Manutenção deste arquivo
- Atualizar ao fim de cada sessão: seções 8 (Estado), 9 (Próximos passos) e 10 (Em aberto).
- Só marcar como confirmado o que foi testado por mim.
- Nunca incluir senhas, chaves, tokens ou dados reais de clientes.