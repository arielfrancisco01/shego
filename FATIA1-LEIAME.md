# Fatia 1 — autenticação ligada ao frontend (sobre as actualizações do Lovable)

Copia estes ficheiros para a raiz do frontend (mesmas pastas; aceita substituir).

**Ficheiros que já existiam e foram alterados** (partem das tuas versões mais recentes do Lovable):
`src/routes/__root.tsx` (acrescenta `AuthProvider`), `src/routes/account.tsx`, `src/components/marketplace/storefront.tsx`
(cabeçalho e barra móvel: "Entrar" / nome), `src/styles.css` (só acrescenta um bloco no fim), `src/test/app-routing.test.tsx`,
`src/routeTree.gen.ts` (gerado). Não toquei em `checkout.tsx`, `index.tsx`, `seller.tsx` nem em `marketplace-data.test.ts`.
Tudo o resto é novo.

1. Cria `.env` (a partir de `.env.example`) com `VITE_API_URL=http://localhost:8000`.
2. `npm run dev`: o frontend abre em **http://localhost:8080**.
3. No backend, `.env`:
   ```
   FRONTEND_URL=http://localhost:8080
   CORS_ALLOWED_ORIGINS=http://localhost:8080
   SANCTUM_STATEFUL_DOMAINS=localhost:8080
   SESSION_DOMAIN=null
   ```
   e `php artisan serve` (porta 8000). Usa `localhost` nos dois lados (não `127.0.0.1`).
4. Testes: `npm test` (11 testes) e `npx tsc --noEmit`.

## Sincronizar com o Lovable no futuro

Quando o Lovable voltar a alterar `__root.tsx`, `account.tsx`, `storefront.tsx` ou `styles.css`, as alterações de
autenticação nesses quatro ficheiros têm de ser reaplicadas. Envia-me as versões novas e eu volto a aplicá-las.
Os restantes ficheiros do Lovable podem ser actualizados à vontade.

## O que mudou

- `src/lib/api.ts`: cliente da API (cookie Sanctum + XSRF, repetição em 419, erros `problem+json`).
- `src/lib/auth.tsx`: `AuthProvider` / `useAuth()` (utilizador via `GET /me`, login, registo, logout, perfil, password).
- Páginas novas: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/email-verification`.
- `/account` exige sessão (redirecciona para `/login?redirect=/account`) e mostra perfil real, reenvio de verificação, alterar perfil e password, terminar sessão.

## Fora desta fatia (continua demonstrativo)

Catálogo, favoritos e sacola (fatias 2 e 3). O checkout exigirá conta e e-mail verificado (fatia 4).
