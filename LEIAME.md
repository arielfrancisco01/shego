# Localização actual com preenchimento automático (frontend)

Copia estes 3 ficheiros para a raiz do frontend (substituem os da fatia 4):
`src/components/marketplace/address-ui.tsx`, `src/lib/orders-api.ts` (novo `reverseGeocode`), `src/test/address-location.test.tsx`.

Precisa do backend `shego-api-geocodificacao-inversa.zip` (rota `GET /api/v1/geo/reverse`).

Ao clicar em "Usar a minha localização actual": o navegador dá as coordenadas, o servidor converte-as em
província, município, bairro e rua, e o formulário é preenchido. O que não for identificado fica vazio e a mensagem
diz o que falta. Se a localização for pouco precisa (>500 m, típico em computadores), avisa para confirmar.
Testes: `npm test` (35).
