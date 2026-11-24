# Fatia 3 — sacola e favoritos ligados à API

Copia estes ficheiros para a raiz do frontend (mesmas pastas; aceita substituir). **Aplica primeiro o backend**
(`shego-api-fase1-fatia3-sacola-favoritos.zip`): migrations, rotas e `ListProducts`/`ListProductsRequest` novos.

Novos: `src/lib/shop-api.ts`, `src/lib/shop-hooks.ts`, `src/test/marketplace-store.test.tsx`.
Alterados: `src/lib/marketplace-store.tsx` (reescrito), `src/lib/catalog.ts` (filtro `slugs`), `src/routes/cart.tsx`,
`src/routes/favorites.tsx`, `src/routes/checkout.tsx`, `src/routes/account.tsx`, `src/test/catalog.test.ts`.

## Como funciona

- **Visitante:** sacola e favoritos ficam no navegador (como antes). Máximo de 10 unidades por produto.
- **Com sessão:** ficam no servidor. Ao iniciar sessão (ou criar conta), o que o visitante tinha é **fundido na conta uma só vez**
  (soma quantidades, limita ao stock, ignora produtos inválidos) e depois apagado do navegador.
- A interface actualiza de imediato; se o servidor recusar (ex.: sem stock), mostra a mensagem e volta ao estado real.
- Terminar sessão esvazia a sacola e os favoritos que se vêem (ficam guardados na conta).
- Sacola, favoritos, checkout e conta mostram os produtos **do catálogo da API** (preço e stock actuais), por slug.

## Como testar

1. Backend: `php artisan migrate`, `php artisan serve`.
2. Frontend: `npm run dev`. Sem sessão, adiciona 2 produtos à sacola e 1 aos favoritos.
3. Faz login (ou cria conta): a sacola e os favoritos devem manter-se e ficar na conta (aba Network: `POST /cart/merge`
   e `POST /me/favorites/merge`; `localStorage` fica sem `shego-cart` / `shego-favorites`).
4. Abre o site noutro navegador com a mesma conta: a sacola e os favoritos aparecem.
5. Altera quantidades (mais de 10 ou acima do stock mostra aviso), remove e esvazia; termina sessão.
6. Testes: `npm test` (24 testes) e `npx tsc --noEmit`.

## Sincronizar com o Lovable no futuro

Além de `__root.tsx`, `account.tsx`, `storefront.tsx`, `styles.css`, `index.tsx`, `products.index.tsx` e
`products.$productId.tsx`, passam a estar alterados `marketplace-store.tsx`, `cart.tsx`, `favorites.tsx` e `checkout.tsx`.
Se o Lovable os voltar a mudar, envia-me as versões novas e eu reaplico as alterações.

## Fora desta fatia

Checkout real (criar encomenda, endereço, pagamento) e a exigência de conta com e-mail verificado: fatia 4.
