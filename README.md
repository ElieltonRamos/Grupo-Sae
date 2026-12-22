# Grupo Sae

Site institucional do Grupo Sae, servidor de licenciamento dos sistemas Blue e painel administrativo, em um único repositório.

![Backend](https://img.shields.io/badge/backend-NestJS-red)
![Frontend](https://img.shields.io/badge/frontend-Angular-green)
![Banco](https://img.shields.io/badge/banco-MySQL-blue)

Este README dá o panorama. Detalhes de implementação estão em [`server/README.md`](server/README.md) e [`web/README.md`](web/README.md). **Quem for trabalhar em um dos apps deve ler este arquivo e o README do app.**

## Contexto

O Grupo Sae reúne dois setores:

- **Sae Consultoria**
- **Blue Tech Informática** (setor de programação): Blue ERP, Blue PDV, Blue Clinic, Blue Media, Blue Academy.

Este projeto substitui:

- o repositório `Sae-Consultoria` (landing page institucional em HTML);
- o servidor de licenças atual (`https://licensing-service-blue-pdv.vercel.app`, com painel em `/admin`).

## Apps

| App       | Stack                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| `server/` | NestJS, Prisma, MySQL                                                              |
| `web/`    | Angular (standalone, signals). Prerender estático nas rotas públicas, admin em CSR |

Um único build do `web/` serve a parte pública e o admin (muda apenas a rota).

## Estrutura

```
Grupo-Sae/
├── package.json        # workspaces: ["server", "web"]
├── README.md
├── server/             # API (ver server/README.md)
└── web/                # Front público + admin (ver web/README.md)
```

## Escopo

**Página pública** (prerenderizada, com SEO): apresentação do Grupo Sae, dos dois setores e dos produtos.

**Admin** (login, fora do índice dos buscadores): gestão de sistemas, clientes e licenças, com

- busca, filtros e ordenação;
- cadastro de sistemas (listar, criar, editar, inativar, **excluir sem licenças**);
- conteúdo da página de venda do sistema (tagline, resumo, descrição, funcionalidades, link, imagens, publicação, ordem);
- cliente: gerenciar as licenças (uma por sistema), com mínimo de uma;
- lista de clientes: mostrar os sistemas e a situação de cada licença;
- situação calculada da licença (ativa, vence em breve, vencida em tolerância, bloqueada, inativa);
- cards de resumo no topo;
- renovação rápida (+1 mês) — por licença;
- **excluir permitido**: sistema sem licenças, cliente com todas as licenças inativas, licença inativa que não seja a única do cliente;
- contato e observações por cliente;
- resumo de utilização (último uso, versão instalada, tipo de negócio) — por licença.

**Licenciamento**: rotas consumidas pelos apps Blue já instalados nos clientes.

**Backup centralizado** (etapa 2): recebimento de backup criptografado dos clientes, armazenado em disco próprio. Somente o `server/` nesta etapa; o módulo de envio ainda não existe no ERP.

**Páginas de venda** (etapa 3): gerar uma página por sistema a partir do cadastro, em `/tecnologia/:code`, substituindo a lista fixa de `products.ts`. Conteúdo cadastrado por sistema (tagline, resumo, descrição, funcionalidades, link, imagens, publicação, ordem). API pública expõe apenas sistemas publicados e ativos.

### Fora de escopo (decidido)

- Histórico de alterações das licenças (tela de auditoria).
- Exportação CSV.
- Esforço de layout responsivo no admin.

## Setup

```bash
# Raiz
npm install

# Server
cd server
cp .env-example .env
npm run prisma:generate && npm run prisma:migrate && npm run prisma:seed
npm run start:dev          # API em /api

# Web
cd web && ng serve

# Versionamento automático (uma vez por clone)
chmod +x .git-hooks/post-commit
git config core.hooksPath .git-hooks
```

Detalhes (variáveis de ambiente, scripts, build) nos READMEs de cada app.

## Versionamento

Hook `post-commit` (`.git-hooks/post-commit`): quando um commit altera arquivos de `server/` ou `web/`, incrementa o patch do `package.json` do app (9 vira o próximo minor, e o minor segue a mesma regra para o major) e incorpora a mudança ao commit com `--amend`. Commits que mexem só na raiz não alteram versão. O `package-lock.json` não é atualizado pelo hook.

## Restrições que valem para o projeto todo

1. **Contrato de licenciamento** em `server/README.md`. Sem retrocompatibilidade com o servidor antigo, que continua no ar até todos os clientes migrarem. A URL do servidor fica fixa dentro do ERP, então precisa ser um domínio estável.
2. **Disponibilidade.** Todos os clientes dependem do servidor de licenças. Os apps toleram queda por um período, mas não deve ser hospedado na mesma máquina da homologação.
3. **Segredos fora do repositório**: chave privada de assinatura do token, `.env`, senhas.
4. **Dados de clientes**: nunca logar `licenseKey`, token, senhas nem conteúdo de backup.
5. **Idioma**: textos de interface, mensagens de erro e logs em português do Brasil. Código e nomes de pastas em inglês.

## Decisões em aberto

Não assumir nenhuma destas; perguntar antes.

- Hospedagem do servidor (VPS, máquina própria, outra) e se o Nest serve o build do `web/` ou se o front fica em host estático separado.
- Host do admin (rota `/admin` no mesmo domínio ou subdomínio) e domínio da página pública (`gruposae.com.br` já existe).
- Grafia da marca: "Grupo Sae" ou "Grupo SAE" (os repositórios atuais usam as duas).
- Identidade visual da página pública (logo, paleta, tipografia) e conteúdo institucional dos setores (serviços da Sae Consultoria, textos dos produtos).
- 2FA e rotação de chave de assinatura (`kid`) do token.
- Domínio do servidor de licenças.
- Quais tabelas entram na métrica de utilização (o seed do ERP deixa `companies`, `users` e `clients` sempre preenchidas).
- Formato interno do arquivo cifrado.

## Instruções para agentes de IA

- Ler este arquivo e o README do app em que for trabalhar antes de alterar código.
- Em caso de dúvida, perguntar. Não presumir regras de negócio, textos institucionais nem valores de configuração.
- Não inventar conteúdo institucional (serviços, depoimentos, preços, números). Usar placeholder explícito quando faltar texto.
- Não alterar o contrato de licenciamento sem pedido explícito.
- Não adicionar itens listados em "Fora de escopo".
- Não gerar documentação extra (novos `.md`) sem ser pedido.
- Respeitar as convenções de cada app (`server/README.md`, `web/README.md`).

# Licença

Software proprietário do **Grupo Sae**.