# Fatia 4 — moradas, checkout, encomendas e área do entregador (frontend)

Copia estes ficheiros para a raiz do frontend (mesmas pastas; aceita substituir). **Aplica primeiro o backend**
(`shego-api-fase1-fatia4-checkout-entregas.zip`): migrations, rotas, `ProvinceSeeder`, `Store.php` e `UserRole.php` novos.

Novos: `src/lib/orders-api.ts`, `src/lib/orders-hooks.ts`, `src/components/marketplace/address-ui.tsx`,
`src/routes/orders.index.tsx`, `src/routes/orders.$number.tsx`, `src/routes/courier.tsx`, `src/test/orders-api.test.ts`.
Alterados: `src/routes/checkout.tsx` (reescrito), `src/routes/account.tsx`, `src/lib/api.ts` (cabeçalhos extra),
`src/lib/auth.tsx` (papel `courier`), `src/styles.css` (bloco no fim), `src/routeTree.gen.ts` (gerado).

## O que o cliente faz
1. **/account → Os seus endereços:** adicionar, editar, apagar e escolher a preferida. O botão "Usar a minha localização actual"
   regista coordenadas para ajudar o entregador (opcional; precisa de permissão do navegador).
2. **/checkout:** exige sessão e e-mail verificado. Escolhe **a morada preferida, outra guardada, ou uma nova** (pode guardá-la),
   e o pagamento (na entrega ou transferência). Confirma → vai para **/orders/{número}**.
3. **/orders/{número}:** mostra o **código de entrega de 6 dígitos (a "assinatura")** enquanto a entrega está em curso, o estado
   (actualiza-se sozinho a cada 15 s) e permite cancelar antes de o entregador recolher. O código também vai por e-mail.
4. **/orders:** lista das encomendas.

## O que o entregador faz (/courier — conta com papel `courier`)
Vê as entregas disponíveis (só província/município do cliente), **aceita** uma, marca cada loja como **recolhida**
(vê morada, telefone e artigos de cada loja) e, ao entregar, **digita o código** do cliente. Cinco erros bloqueiam a entrega.
Em pagamento na entrega, vê o valor a cobrar.

## Como testar (resumo; detalhes no `docs/FATIA4-CHECKOUT-ENTREGAS.md` do backend)
1. Backend: `php artisan migrate`, `php artisan db:seed --class=ProvinceSeeder`, `php artisan serve`.
2. Cria duas contas em `/register` (cliente e entregador). No `php artisan tinker`, dá o papel à segunda:
   `App\Models\User::where('email','entregador@…')->first()->forceFill(['role'=>'courier'])->save();`
   e confirma os e-mails (links no `storage/logs/laravel.log`). Dá morada de recolha a uma loja (ver o doc do backend).
3. Como cliente: adiciona produtos de lojas diferentes → `/checkout` → confirma. Vê o código em `/orders/…`.
4. Como entregador: `/courier` → Aceitar → Recolhido (em cada loja) → código errado (vê as tentativas) → código certo.
5. Volta ao cliente: encomenda "Entregue", pagamento "Pago", código já não aparece.
6. Testes: `npm test` (30 testes) e `npx tsc --noEmit`.

## Sincronizar com o Lovable
Passam também a estar alterados por mim: `checkout.tsx` e `account.tsx` (além dos listados em fatias anteriores). Se o Lovable os mudar, envia-mos.
