# Fatia 2 — catálogo ligado ao frontend

Copia estes ficheiros para a raiz do frontend (mesmas pastas; aceita substituir). **Aplica primeiro o backend**
(`shego-api-fase1-fatia2-catalogo.zip`): migrations, seeder e rotas.

Alterados (Lovable): `src/routes/index.tsx` (2 linhas), `src/routes/products.index.tsx`, `src/routes/products.$productId.tsx`.
Novos: `src/lib/catalog.ts`, `src/lib/use-debounced-value.ts`, `src/components/marketplace/catalog-ui.tsx`, `src/test/catalog.test.ts`.

## Como testar

1. Backend: `php artisan migrate`, `php artisan db:seed --class=CatalogSeeder`, `php artisan serve`.
2. Frontend: `npm run dev` (http://localhost:8080). Já tens `VITE_API_URL` da fatia 1.
3. Verifica:
   - `/` mostra "Favoritos da comunidade" (4 destaques) e "Novidades para si" (4 mais recentes), com imagens vindas de `http://localhost:8000/storage/...`.
   - `/products`: pesquisa, categoria, preço mín./máx., "4,7+ estrelas", "Em promoção" e as 6 ordenações filtram **no servidor** (aba Network: pedidos a `/api/v1/products?...`).
   - `/products/tenis-runner`: dados reais; o título do separador é o do produto. `/products/inexistente` mostra a página 404.
4. Testes: `npm test` (15 testes) e `npx tsc --noEmit`.

## Notas

- O `id` do produto no frontend continua a ser o **slug** (`tenis-runner`); a API devolve também o ULID em `id`.
- Preços: a API fala em unidades menores (2850000 = 28 500 Kz); `toProduct()` converte. Os filtros de preço do ecrã (em Kz) são convertidos em `toQueryString()`.
- O detalhe do produto carrega no servidor (SSR): o servidor Node do frontend precisa de alcançar a API (`VITE_API_URL`).
- **Ainda demonstrativo:** sacola, favoritos, checkout e conta de favoritos usam o catálogo estático por slug (iguais aos do seeder).
  Passam para a API na fatia 3.
- As categorias do ecrã (ícones/cores) continuam em `marketplace-data.ts`; o filtro aceita o nome ("Acessórios") e a API trata o resto.
