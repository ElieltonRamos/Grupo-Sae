# Web

Front do Grupo Sae em um único projeto Angular: página pública institucional (prerenderizada, com SEO) e painel admin (login, renderizado no navegador). Panorama geral em [`../README.md`](../README.md); API em [`../server/README.md`](../server/README.md).

## Stack

Angular 22 (standalone components, signals) com prerender estático nas rotas públicas e Tailwind 4. Requer Node `^22.22.3`, `^24.15.0` ou `>=26`.

## Setup

```bash
cd web && npm install
npm start                   # desenvolvimento
npm run build               # gera o build com as rotas públicas prerenderizadas
```

- URL da API: `environment.ts` (`apiUrl`), relativa (`/api`) quando servido junto do `server/`, absoluta em desenvolvimento (a porta do `server/` vem do `.env` dele).
- Fonte de verdade dos scripts: `package.json`.

## Estrutura

```
web/
├── public/                  # robots.txt, sitemap.xml, imagens, favicon
└── src/
    ├── environments/        # environment.ts (apiUrl: '/api'), environment.development.ts (http://localhost:3000/api)
    ├── styles.css           # tokens globais (cores, tipografia, espaçamento)
    └── app/
        ├── app.routes.ts
        ├── app.routes.server.ts   # modo de renderização por rota
        ├── core/                  # interceptors, guards, services globais
        ├── shared/                # componentes e utilitários comuns
        │   ├── brand.ts           # BRAND_NAME
        │   ├── products.ts        # slugs dos produtos, usados também no prerender (etapa 3: virão do cadastro de sistemas)
        │   └── page-meta.ts       # title, description e noindex
        ├── site/                  # área pública (lazy)
        │   ├── layout/            # header, footer
        │   └── pages/             # home, consultoria, tecnologia, produto, contato
        └── admin/                 # painel (lazy, CSR)
            ├── layout/
            └── features/
                ├── systems/       # admin/features/systems/ — listar, criar, editar, inativar sistemas
                ├── customers/     # clientes e licenças
                ├── licenses/      # gestão de licenças por cliente (em aberto: rotas admin para licenças)
                └── backup/        # etapa 2 (somente server/ por enquanto)
```

## Rotas e renderização

| Rota                   | Conteúdo                                                       | Renderização |
| ---------------------- | -------------------------------------------------------------- | ------------ |
| `/`                    | Grupo Sae e os dois setores                                    | Prerender    |
| `/consultoria`         | Sae Consultoria                                                | Prerender    |
| `/tecnologia`          | Blue Tech Informática e lista de produtos                      | Client (CSR) |
| `/tecnologia/:code`    | Detalhe do produto                                             | Client (CSR) |
| `/contato`             | Formas de contato                                              | Prerender    |
| `/admin/**`            | Painel (login, clientes, resumo)                               | Client (CSR) |

- Definir o modo em `app.routes.server.ts` com `RenderMode.Prerender` (público) e `RenderMode.Client` (admin). Confirmar o nome exato das opções (`outputMode` etc.) na documentação da versão do Angular instalada.
- `site/` e `admin/` carregados com `loadChildren` (lazy). **O bundle público não pode carregar o painel.**
- `/tecnologia` e `/tecnologia/:code` são CSR, alimentadas por `GET /api/public/products` e `GET /api/public/products/:code`. Demais páginas públicas continuam com prerender.
- `products.ts` removido; produtos vêm do cadastro de sistemas via API pública.

## Área pública

### SEO

- `Title` e `Meta` do Angular em cada página (title, description, Open Graph).
- `public/sitemap.xml` e `public/robots.txt`.
- `robots.txt` com `Disallow: /admin`; rotas do admin com `noindex`.
- Imagens com `NgOptimizedImage`, fontes locais. Desempenho pesa mais para o Google que o framework.

### Conteúdo

- **Não inventar texto institucional** (serviços, números, depoimentos, preços). Onde faltar conteúdo, usar placeholder explícito e visível no código (`TODO: conteúdo`).
- Textos em português do Brasil.
- Grafia da marca ainda em aberto ("Grupo Sae" ou "Grupo SAE"): centralizar o nome em uma constante, para trocar em um lugar só.

### Prerender

Código que usa `window`, `document` ou `localStorage` não pode rodar durante o build das rotas públicas. Usar `afterNextRender` ou `isPlatformBrowser`. Rotas `Client` (admin) não têm essa restrição, mas código compartilhado em `core/` e `shared/` precisa respeitá-la.

## Admin

Telas previstas (ver escopo no README da raiz):

- **Login.**
- **Sistemas** (`admin/features/systems/`): listar, criar, editar, inativar, **excluir (sem licenças)**. `code` só é definido na criação. Estrutura `admin/features/systems/{components,pages,services,types}`.
- **Conteúdo da página de venda** do sistema: tagline, resumo, descrição, funcionalidades (título + descrição), link (CTA), imagens (upload JPG/PNG/WebP ≤ 2 MB, ordem, capa), publicação, ordem.
- **Lista de clientes**: busca por nome/CNPJ; filtros por status, plano, sistema e "vence em N dias"; ordenação por coluna; indicador visual da situação calculada (ativa, vence em breve, vencida em tolerância, bloqueada, inativa); botão de copiar chave; ações: editar cliente, adicionar licença, **excluir (todas licenças inativas)**.
- **Cliente**: gerenciar as licenças (uma por sistema), com mínimo de uma.
- **Lista de clientes**: mostrar os sistemas e a situação de cada licença.
- **Cards de resumo** no topo: total, ativos, vencendo em até 7 dias, vencidos, inativos — **baseados nas licenças**.
- **Formulário de cliente**: dados do cliente (nome, CNPJ, contato, observações) e suas licenças (sistema, plano, validade, status), contato e observações.
- **Licença**: renovar (+1 mês), inativar/reativar, utilização (último uso, versão instalada, tipo de negócio e tabelas com registros no último envio), **excluir (inativa, não única)**.
- **Backups** por licença: listar e baixar.

Excluir definitivamente deve ser difícil de acionar (escondido, com confirmação). Padrão do botão principal é **inativar**. Exclusões seguem as mesmas regras da API.

Fora de escopo: histórico de alterações, exportação CSV e esforço de layout responsivo.

A situação calculada vem pronta do `server/`; o front não recalcula regras de licença.

## Convenções (mesmas do front do Blue ERP)

- Estrutura: `features/{feature}/{components,pages,services,types}`. Standalone components.
- Services `providedIn: 'root'`, `inject(HttpClient)`, retornam `Observable`. Um `authInterceptor` injeta a credencial do admin e envia `Authorization: Bearer <token>`.
- Estado: sem store global; services + `signal()` local.
- Rotas com `authGuard` no `/admin/**`.
- **Ao criar componentes, consultar `styles.css` e usar os tokens globais.** Não hardcodar cor, exceto cor de marca de terceiros. Tailwind 4, com os tokens (cores) em `styles.css` via `@theme`, e usar essas classes em vez de hardcodar cor.
- Mensagens ao usuário em pt-BR. Erros da API exibidos via serviço de notificação.
- Formulários reativos (`ReactiveFormsModule`), com mensagens de validação em pt-BR.
- Admin autenticado com JWT via `Authorization: Bearer` (ver `server/README.md`). Onde o front guarda o token está em aberto; confirmar antes de implementar.
- Não colocar segredo, chave de licença completa nem token em `localStorage`, logs de console ou URL.

## Decisões em aberto

Perguntar antes de assumir:

- Logo, paleta definitiva, tipografia e tema claro/escuro. A paleta atual é neutra e provisória.
- Se o front será servido pelo `server/` (`ServeStaticModule`) ou por host estático separado (muda `apiUrl` e o roteamento do fallback do admin).
- Host do admin (`/admin` no mesmo domínio ou subdomínio).
- Canal e dados de contato da página `/contato`.
- Conteúdo de cada setor e de cada produto.
- `sitemap.xml` depende do domínio da página pública (ainda não definido). `robots.txt` já existe com `Disallow: /admin`.
- O `/admin` ainda não tem `authGuard` nem o `authInterceptor`; entram junto com o login.