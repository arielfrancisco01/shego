# Modernização do marketplace Shego

## Objetivo

Transformar a página inicial vazia do projeto numa experiência de marketplace Shego completa, em português, com preços em AOA e dados demonstrativos. O site existente foi analisado: já apresenta a marca, categorias, novidades, promoções e recomendações, mas repete imagens e produtos e não oferece fluxos completos. A nova proposta mantém a descoberta por categorias e a identidade Shego, com uma linguagem comercial mais clara e consistente.

## Entrega

- Criar uma página inicial comercial com navegação, pesquisa, categorias, campanha, produtos em destaque e secções de descoberta.
- Criar catálogo pesquisável com categorias, filtros, ordenação e ações de favoritos e carrinho.
- Criar detalhe de produto com imagens, preço/desconto, vendedor, variações, quantidade, entrega e itens relacionados.
- Criar carrinho e checkout demonstrativo com resumo e formulário, sem processar pagamentos.
- Criar área de conta demonstrativa com perfil, encomendas, endereços e favoritos.
- Criar painel inicial do vendedor com resumo, produtos, encomendas e indicadores demonstrativos.
- Fazer os fluxos navegáveis entre páginas e adaptar navegação, grelha e ações para telemóvel.

## Direção visual

Paleta comercial própria, com coral Shego como acento, base clara e tons de tinta/carvão; tipografia expressiva nos títulos e simples no restante; fotografias de campanha e produtos, ícones consistentes, bordas discretas e movimento subtil. A composição será inspirada na variedade, descoberta e clareza de marketplaces, sem reproduzir marcas de referência.

## Abordagem técnica

- Manter TanStack Start e a página inicial em `/`; acrescentar páginas independentes para catálogo, produto, carrinho, checkout, conta e vendedor.
- Separar dados demonstrativos, tipos e estado partilhado dos elementos visuais; manter favoritos e carrinho no armazenamento local do navegador.
- Usar componentes e tokens de estilo existentes/definidos pelo projeto, sem adicionar serviços de servidor, contas reais ou pagamentos.
- Incluir metadados próprios nas páginas e preservar o funcionamento da aplicação existente.

## Validação

Verificar a página inicial e os fluxos de pesquisa, navegação para detalhe, favorito, carrinho e checkout no preview, incluindo apresentação em ecrã pequeno; executar os testes de navegação existentes e conferir os registos de compilação.
