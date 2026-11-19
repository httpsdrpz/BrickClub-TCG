# Brick Search Engine V1 — entrega

Implementado no projeto existente C:/Users/pedro/Documents/Codex/BrickClubTCG. Escopo: Prompt 06, sem iniciar Prompt 07.

## Funcionalidades
Busca offline por nome completo/parcial, acentos e caixa normalizados, numeração com denominador, zeros preservados na apresentação, coleção/nome/ID/série e metadados explícitos. Filtros combinados por coleção, idioma, raridade, tipo/categoria e série. Seis ordenações com desempate determinístico; debounce de 200 ms, descarte de respostas obsoletas, páginas de 24 registros e grid virtualizado. Histórico opcional local, com isolamento por conta e SQL parametrizado.

Os resultados mostram metadados, quantidade e favorito quando presentes. Abrem os detalhes existentes em modo offline. Adicionar à coleção e favoritar continuam usando os contratos existentes. O scanner usa o mesmo núcleo de busca; seleção permanece manual, sem reconhecimento automático. Catálogo inválido, ausência de resultados e falhas de busca/histórico possuem estados explícitos.

## Arquitetura
CardSearchService e CardCatalogRepository separam a interface do catálogo. LocalCardCatalogRepository indexa em memória o cache carregado pela camada LibraryProvider. O mecanismo não acessa HTTP. O histórico utiliza o SQLite existente no dispositivo e localStorage na web. A integração de conta e sincronização anterior permanece; ela não faz parte do mecanismo de pesquisa e não foi removida.

Não havia uma camada independente identificada como Collection Engine da fase 05. Foram reutilizados club_cache, club_queue, club_preferences e a camada de coleção já operacional. Não houve implementação de outro backend ou outra coleção.

## Consultas para conferir
- Magikarp ou magi: encontra o exemplo existente.
- 199/193 e 199 / 193: encontra Magikarp no pequeno catálogo demonstrativo disponível, sem inferir outra carta/coleção.
- 199: encontra todos os registros locais com esse número.
- evolucoes em paldea: normaliza o nome acentuado da coleção.
- Pikachu com idioma EN e raridade Comum: combina os campos existentes.
- 025/198: a lógica aceita e preserva zeros; não foi criado um registro artificial no catálogo do produto para produzir resultado. Os testes usam fixtures isoladas para este caso.

## Validação executada
- TypeScript: aprovado, sem erros.
- ESLint: aprovado, sem erros.
- Jest: 14 suítes, 90 testes aprovados, zero falhas. Cobertura funcional inclui nome, acentos, números, variantes, filtros, ordenação, paginação, ausência de HTTP, digitação rápida/respostas obsoletas, falhas e retry, histórico parametrizado, navegação até detalhes, coleção/favoritos e scanner.
- Exportação Expo Android: aprovada, dist/search-android.
- Exportação Expo iOS: aprovada, dist/search-ios.
- Testes de configuração do ambiente de desenvolvimento: 4 aprovados.
- Teste de integração do backend: não validado; a conexão ao servidor temporário em 127.0.0.1 foi bloqueada pelo ambiente com EACCES. Nenhum código do backend foi alterado.

A auditoria inicial encontrou 25 falhas nos testes anteriores: o suporte de teste ainda proibia montar o provedor conectado atual, além de conter expectativas de telas antigas. O provedor isolado foi corrigido somente nos testes; o provedor de produção continua real. As asserções foram atualizadas para os controles e rotas existentes. A suíte final passou integralmente.

## Limitações e pendências
O catálogo demonstrativo contém somente os seis exemplos já presentes. Ele aparece identificado quando não há cache de catálogo real. Não é uma base oficial completa. Os exemplos não vinculados à conta não podem ser adicionados/favoritados como se fossem registros reais; o salvamento existente continua disponível para registros vinculados.

Imagens remotas não são carregadas pela busca nem pelos detalhes abertos a partir dela. Quando não há imagem local, a interface informa a indisponibilidade. Não há novos preços, API externa, scraping ou IA. O asset original adequado da marca segue pendente da fase anterior e não foi substituído.

Não houve teste em dispositivo físico ou garantia de desempenho em catálogo grande. Validar Android e iOS em modo avião, persistência após reinício, conta de teste com cache real, câmera, teclado, acessibilidade e scroll. A navegação automatizada utiliza dados e provedor isolados de teste, sem validar um servidor real ou a instalação nativa do SQLite. As exportações comprovam geração dos bundles; não equivalem a execução física.

## Arquivos criados
- src/features/search/types.ts
- src/features/search/services/local-search.ts
- src/features/search/services/search-history.ts
- src/features/search/services/search-history.web.ts
- src/features/search/hooks/use-local-catalog.ts
- src/features/search/hooks/use-card-search.ts
- src/features/search/screens/search-screen.tsx
- tests/helpers/mock-library.tsx
- tests/unit/local-search.test.ts
- tests/unit/search-history.test.ts
- tests/integration/card-search-hook.test.tsx
- ARCHITECTURE.md
- ROADMAP.md
- SEARCH_ENGINE.md

## Arquivos alterados
- src/app/(tabs)/search.tsx
- src/features/official/types.ts
- src/features/official/services/demo-repository.ts
- src/features/club/service.ts
- src/features/library/provider.tsx
- src/features/library/provider.web.tsx
- src/features/scanner/services/manual-recognition-engine.ts
- src/features/scanner/screens/brick-scanner-screen.tsx
- src/features/reference/screens/card-detail-screen.tsx
- tests/helpers/official-router.tsx
- tests/integration/scanner-engine.test.tsx
- tests/integration/official-screens.test.tsx
- tests/integration/navigation.test.tsx
- tests/integration/tabs.test.tsx

ROADMAP.md e ARCHITECTURE.md documentam o estado e as pendências. Não foram adicionadas dependências.
