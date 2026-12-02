# Vendas Web2IF — Frontend (Angular + PrimeNG)

Trabalho final da disciplina **Programação Web 2**
Professor: **Danilo Souza Almeida**
Aluno: **Rodrigo Justo da Silva**

Aplicação frontend em **Angular 21** (standalone components + signals) com a biblioteca de componentes **PrimeNG 21** (tema Aura + PrimeIcons), que consome a API REST do backend `vendas-web2if-backend` (Spring Boot).

Não há login nem autenticação. O foco é o **cadastro de produtos** e a **realização de vendas**.

> [!WARNING]
> **Professor, encontrei um bug no backend:** depois da primeira venda cadastrada, `GET /api/vendas` retorna **erro 500** (`LazyInitializationException`). Com isso, o **Histórico de Vendas** não carrega. O problema não está no frontend.
>
> **Correção (uma linha, sem alterar o código Java):** adicionar no `.env` do backend:
> ```properties
> spring.jpa.open-in-view=true
> ```
> Detalhes em [Observação: erro 500 no histórico de vendas](#observação-erro-500-no-histórico-de-vendas-backend).

## Funcionalidades

**Produtos** (`/produtos`)
- Listagem com nome, descrição, categoria, preço, estoque e status (ativo/inativo), com ordenação e paginação (`p-table`, `p-tag`).
- Cadastro em modal (`p-dialog`) com validações: nome 2–150 caracteres, descrição até 500, preço > 0, estoque ≥ 0, categoria obrigatória, ativo (padrão: sim).
- **Diferencial:** edição (`PUT`) e exclusão (`DELETE`) com confirmação (`p-confirmdialog`).
- Cadastro rápido de **categoria** em modal, pelo botão "Nova categoria" ou pelo botão `+` ao lado do campo de categoria. A categoria criada já fica selecionada no produto.

**Vendas** (`/vendas`)
- Seleção de produtos (somente ativos e com estoque) e da quantidade de cada item.
- Carrinho com **subtotal por item** e **total da venda calculados em tempo real**. A quantidade pode ser alterada no próprio carrinho e é limitada ao estoque disponível.
- Se o mesmo produto for adicionado duas vezes, as quantidades são somadas.
- Ao finalizar, envia `POST /api/vendas` com status `FINALIZADA` e a lista de itens, sem usuário. Depois exibe um Toast de sucesso e limpa o carrinho.
- **Histórico de vendas** com ID, data, status, quantidade de itens e valor total, e um botão para ver os itens da venda.

**Feedback ao usuário:** mensagens de sucesso, aviso e erro com `p-toast`. As mensagens de validação do backend (erro 400) são exibidas no toast.

## Estrutura do projeto

```
src/app/
├── models/                 # interfaces TypeScript
│   ├── categoria.ts
│   ├── produto.ts
│   └── venda.ts            # Venda, ItemVenda, ItemCarrinho
├── services/               # comunicação HTTP (HttpClient)
│   ├── categoria.service.ts   # CategoriaService
│   ├── product.service.ts     # ProductService
│   ├── venda.service.ts       # VendaService
│   └── erro-api.ts            # converte erros da API em mensagens legíveis
├── pages/
│   ├── produtos/           # tela de produtos + modal de categoria
│   └── vendas/             # nova venda + histórico
├── app.ts / app.html       # menu (p-menubar), p-toast e p-confirmdialog
├── app.routes.ts           # rotas /produtos e /vendas
└── app.config.ts           # HttpClient, PrimeNG (tema Aura), locale pt-BR
```

## Pré-requisitos

- Node.js 20.19+ ou 22.12+ (testado com Node 22)
- Backend `vendas-web2if-backend` rodando em `http://localhost:8085`

## Instalação

```bash
npm install
```

## Execução

```bash
ng serve --proxy-config proxy.conf.json
```

Se o Angular CLI não estiver instalado globalmente, use `npx ng serve --proxy-config proxy.conf.json` ou `npm start`. O `proxy.conf.json` também está configurado no `angular.json`.

Acesse **http://localhost:4200**.

## Sobre o proxy e o CORS

Os controllers do backend aceitam apenas a origem `http://localhost:5501` (`@CrossOrigin`). O `proxy.conf.json` redireciona `/api` para `http://localhost:8085`, então os serviços Angular usam caminhos relativos (`/api/produtos` etc.).

Só o `changeOrigin` **não basta** para `POST`/`PUT`/`DELETE`. Nessas requisições o navegador envia o cabeçalho `Origin: http://localhost:4200`, e o Spring responde **403 – Invalid CORS request**. Por isso o proxy também reescreve o cabeçalho `Origin` para a própria origem do backend, sem nenhuma alteração no backend:

```json
{
  "/api": {
    "target": "http://localhost:8085",
    "secure": false,
    "changeOrigin": true,
    "headers": { "Origin": "http://localhost:8085" }
  }
}
```

## Observação: erro 500 no histórico de vendas (backend)

No backend original, depois que existe pelo menos uma venda, `GET /api/vendas` retorna **500** (`LazyInitializationException` ao serializar `Venda.itens`). Isso acontece porque o `application.properties` define `spring.jpa.open-in-view=false` e a coleção de itens é carregada de forma *lazy*. Nesse caso o frontend mostra uma mensagem de erro no histórico, mas o cadastro de vendas continua funcionando.

Para corrigir sem mexer no código Java, inicie o backend com uma destas opções:

- adicionar a linha abaixo no arquivo `.env` do backend:
  ```properties
  spring.jpa.open-in-view=true
  ```
- ou definir a variável de ambiente `SPRING_JPA_OPEN_IN_VIEW=true` antes de rodar o backend.

## Tecnologias

- Angular 21 (standalone components, signals, reactive forms)
- PrimeNG 21 + @primeuix/themes (Aura) + PrimeIcons
- HttpClient (`@angular/common/http`)

Componentes PrimeNG utilizados: `p-menubar`, `p-toolbar`, `p-card`, `p-table`, `p-tag`, `p-dialog`, `p-button`, `pInputText`, `pTextarea`, `p-inputnumber`, `p-select`, `p-toggleswitch`, `p-toast`, `p-confirmdialog`, `pTooltip`.
