# Web

Front do Grupo Sae em um único projeto Angular: página pública institucional e painel admin. A página de tecnologia e os detalhes dos produtos são carregados no navegador pela API pública; o admin é protegido por login e renderizado no navegador. Panorama geral em [`../README.md`](../README.md); API em [`../server/README.md`](../server/README.md).

## Stack

Angular 22 (standalone components, signals) com Tailwind 4. Requer Node `^22.22.3`, `^24.15.0` ou `>=26`.

## Setup

```bash
cd web && npm install
npm start                   # desenvolvimento
npm run build               # build com o modo de renderização definido em app.routes.server.ts
```

- URL da API: `environment.ts` (`apiUrl: '/api'`). Em desenvolvimento, o `proxy.conf.json` encaminha `/api` para `http://localhost:3006`.
- `environment.development.ts` não existe mais.
- Fonte de verdade dos scripts: `package.json`.

## Estrutura

```
web/
├── public/                  # robots.txt, sitemap.xml, imagens, favicon
└── src/
    ├── environments/        # environment.ts (apiUrl: '/api')
    ├── app.routes.ts
    ├── app.routes.server.ts # modo de renderização por rota
    ├── styles.css           # tokens globais (cores, tipografia, espaçamento)
    ├── core/                # interceptors, guards e services globais
    │   └── auth/            # login, authGuard, guestGuard e authInterceptor
    ├── shared/              # componentes e utilitários comuns
    │   ├── brand.ts         # BRAND_NAME
    │   ├── page-meta.ts     # title, description e noindex
    │   └── toastr/          # NotificationService
    ├── site/                # área pública (lazy)
    │   ├── layout/          # header e footer
    │   ├── pages/           # home, consultoria, tecnologia, produto, contato
    │   ├── services/        # ProductsService
    │   ├── types/           # Product e ProductImage
    │   └── utils/           # formatação de preço
    └── admin/               # painel (lazy, CSR)
        ├── layout/          # layout, navegação e tema
        └── features/
            ├── auth/        # login
            ├── systems/     # sistemas, página, imagens, instaladores, planos e tipos de empresa
            ├── customers/   # clientes e licenças
            ├── licenses/    # gestão de licenças por cliente
            └── backup/      # etapa 2 (somente server/ por enquanto)
```

## Rotas e renderização

| Rota                   | Conteúdo                                                       | Renderização |
| ---------------------- | -------------------------------------------------------------- | ------------ |
| `/`                    | Grupo Sae e os dois setores                                    | Prerender    |
| `/consultoria`         | Sae Consultoria                                                | Prerender    |
| `/tecnologia`          | Blue Tech Informática e lista de produtos                      | Client (CSR) |
| `/tecnologia/:code`    | Detalhe do produto                                             | Client (CSR) |
| `/contato`             | Formas de contato                                              | Prerender    |
| `/admin/login`         | Login do administrador                                         | Client (CSR) |
| `/admin/clientes`      | Clientes e licenças                                            | Client (CSR) |
| `/admin/sistemas`      | Sistemas e sua ficha                                           | Client (CSR) |
| `/admin/**`            | Painel protegido                                                | Client (CSR) |

- O modo é definido em `app.routes.server.ts` com `RenderMode.Prerender` e `RenderMode.Client`.
- `site/` e `admin/` são carregados com `loadChildren` (lazy). **O bundle público não deve carregar o painel.**
- `/tecnologia` e `/tecnologia/:code` são CSR, alimentadas respectivamente por `GET /api/public/products` e `GET /api/public/products/:code`.
- Os produtos não vêm mais de uma lista fixa: `ProductsService` consome a API pública.
- Imagens públicas usam `NgOptimizedImage` quando aplicável.

## Área pública

### SEO

- `Title` e `Meta` do Angular em cada página (`PageMeta`), incluindo title e description.
- `public/sitemap.xml` e `public/robots.txt`.
- `robots.txt` com `Disallow: /admin`; rotas do admin usam `noindex`.
- Imagens com `NgOptimizedImage`, fontes locais. Desempenho pesa mais para o Google que o framework.

### Conteúdo

- **Não inventar texto institucional** (serviços, números, depoimentos, preços). Onde faltar conteúdo, usar placeholder explícito e visível no código (`TODO: conteúdo`).
- Textos em português do Brasil.
- Grafia da marca ainda em aberto ("Grupo Sae" ou "Grupo SAE"); o nome é centralizado em uma constante.
- Produtos públicos exibem o menor preço entre os planos ativos como `startingPrice`, quando existir, além de logo, resumo, funcionalidades, imagens e CTA cadastrados.

### Prerender e CSR

- As rotas públicas institucionais `/`, `/consultoria` e `/contato` usam prerender.
- `/tecnologia` e `/tecnologia/:code` usam `RenderMode.Client`, pois carregam produtos da API pública no navegador.
- Código que usa `window`, `document` ou `localStorage` deve respeitar a execução fora do navegador. Usar `isPlatformBrowser` quando necessário.
- Código compartilhado em `core/` e `shared/` precisa respeitar essa restrição.

## Admin

Telas implementadas ou previstas no escopo atual:

- **Login**, com `guestGuard` para impedir acesso duplicado e `authGuard` nas rotas internas.
- **Sistemas** (`admin/features/systems/`): listar, criar, editar, inativar e excluir sem licenças.
- Ficha do sistema com abas:
  - Geral: nome, código, logo, situação e exclusão;
  - Página do site: tagline, resumo, descrição, funcionalidades, link, publicação e ordem;
  - Imagens: upload JPG/PNG/WebP até 2 MB, ordem, texto alternativo, capa e exclusão;
  - Instalação: instaladores `.zip` até 95 MB, versão, download, exclusão e passos de instalação;
  - Planos: catálogo de módulos, tipos de empresa e planos com preço, módulos e situação ativa.
- **Lista de clientes**: busca por nome/CNPJ; filtros por status, plano, sistema e "vence em N dias"; ordenação por coluna; indicador visual da situação calculada; botão de copiar chave; ações de editar cliente, adicionar licença e excluir quando todas as licenças estiverem inativas.
- **Cliente**: gerenciar as licenças, uma por sistema, com mínimo de uma.
- **Cards de resumo** no topo: total, ativos, vencendo em até 7 dias, vencidos e inativos — baseados nas licenças.
- **Formulário de cliente**: dados do cliente e licenças com sistema, plano, validade, situação e opções fiscais/comerciais da licença.
- **Licença**: renovar (+1 mês), inativar/reativar, utilização e exclusão quando inativa e não for a única do cliente.
- **Backups** por licença: listar e baixar. A tela ainda está fora do módulo implementado no web.

Excluir definitivamente deve ser difícil de acionar (escondido, com confirmação). Padrão do botão principal é **inativar**. Exclusões seguem as mesmas regras da API.

Fora de escopo: histórico de alterações, exportação CSV e esforço de layout responsivo no admin.

A situação calculada vem pronta do `server/`; o front não recalcula regras de licença.

## Convenções

- Estrutura: `features/{feature}/{components,pages,services,types}`. Standalone components.
- Services `providedIn: 'root'`, `inject(HttpClient)`, retornam `Observable`. O `authInterceptor` injeta a credencial do admin e envia `Authorization: Bearer <token>` nas chamadas da API, exceto login.
- Estado: sem store global; services + `signal()` local.
- Rotas internas com `authGuard`; login com `guestGuard`.
- O token do admin é armazenado em `localStorage` na chave `gruposae.token`. O interceptor remove a sessão e redireciona para `/admin/login` quando uma chamada autenticada retorna `401`.
- **Ao criar componentes, consultar `styles.css` e usar os tokens globais.** Não hardcodar cor, exceto cor de marca de terceiros. Tailwind 4, com os tokens (cores) em `styles.css` via `@theme`, e usar essas classes em vez de hardcodar cor.
- O tema claro/escuro é controlado por `ThemeService`, armazenado em `localStorage` na chave `gruposae.theme`, e alternado no layout do admin.
- Mensagens ao usuário em pt-BR. Erros da API exibidos via `NotificationService` (toastr).
- Formulários reativos (`ReactiveFormsModule`), com mensagens de validação em pt-BR.
- Não colocar senha, chave de licença completa, token ou segredo em logs, URLs ou conteúdo de interface. O token do admin é a exceção necessária e fica no `localStorage` conforme a implementação atual.

## Decisões em aberto

Perguntar antes de assumir:

- Se o front será servido pelo `server/` (`ServeStaticModule`) ou por host estático separado (muda `apiUrl` e o roteamento do fallback do admin).
- Host do admin (`/admin` no mesmo domínio ou subdomínio).
- Canal e dados de contato da página `/contato`.
- Conteúdo institucional de cada setor e produto.
- Domínio da página pública; `sitemap.xml` depende dele.
- O módulo de backups no web ainda não existe; somente o `server/` está implementado nessa etapa.
