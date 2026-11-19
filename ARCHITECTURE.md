# Brick Club TCG — arquitetura observada

## Aplicativo e dados existentes
Expo SDK 58, React Native, TypeScript e Expo Router. A navegação existente permanece em src/app, com tabs e card/[id]. O Design System fica em src/shared/ui. LibraryProvider adapta os contratos existentes de ClubProvider para as telas. No dispositivo, expo-sqlite abre brickclub-tcg.db; club_cache, club_queue e club_preferences continuam responsáveis pelo catálogo em cache, quantidades e preferências. A autenticação e sincronização já existentes foram preservadas; não foram implementadas nesta fase.

Não foi encontrada uma camada independente identificada como Collection Engine da fase 05. A fase 06 reutiliza os contratos e a persistência existentes, sem criar uma segunda coleção.

## Pesquisa V1
- src/features/search/types.ts: CardSearchQuery, CardSearchResult, CardSearchService e CardCatalogRepository (search e getById).
- services/local-search.ts: índice normalizado em memória construído sobre os registros disponíveis no cache. Filtra metadados explícitos, normaliza acentos e espaços, compara numeração como strings e mantém a numeração original. Variantes devem possuir IDs únicos. Ordenação natural e desempates determinísticos. Páginas padrão de 24, limite máximo de 100.
- hooks/use-local-catalog.ts: reutiliza o catálogo carregado pelo LibraryProvider. Sem registros, utiliza somente os seis exemplos locais já existentes e os identifica como demonstração. Não grava esses exemplos na coleção da conta.
- hooks/use-card-search.ts: debounce de 200 ms, AbortController e geração lógica para descartar respostas antigas; bloqueio de paginação duplicada.
- screens/search-screen.tsx: FlatList responsiva, filtros com valores presentes, ordenação, quantidades, favoritos e navegação aos detalhes. Somente imagens locais são carregadas nesta rota.
- services/search-history.ts: histórico opcional no mesmo SQLite, tabela brick_search_history isolada por conta ou visitante. SQL parametrizado, índice de recência, até 20 termos armazenados e oito apresentados. Implementação web usa armazenamento local do navegador. Falhas do histórico não bloqueiam a busca.

O scanner manual chama searchLocalCards, o mesmo núcleo de correspondência. Os detalhes usam a mesma fonte local, inclusive o fallback demonstrativo. Adicionar/favoritar usa os contratos existentes e fica indisponível para exemplos não vinculados ao catálogo da conta. A câmera e os arquivos temporários não foram reimplementados.

## Limites e evolução
O motor não realiza HTTP nem consulta preços. O provedor da aplicação mantém sua sincronização anterior; busca offline não equivale a remover essa integração. A adição existente salva localmente e pode tentar a sincronização já implementada. O catálogo não é completo; ausência local não prova inexistência da carta.

O contrato permite substituir a implementação local por outro repositório; não há adaptador remoto novo. Catálogos maiores exigem medições reais e possivelmente índices SQL/FTS, mantendo os mesmos contratos. Não há reconhecimento automático ou modelos de IA nesta fase.

## Readiness de backend (Prompt 10)

A auditoria atual e os limites de integração estão em docs/backend/ARCHITECTURE.md. A preparação não substitui o armazenamento ou a UI. Repositórios locais, configuração opcional e contratos de variante/preço/sync estão isolados de qualquer SDK Supabase. SQL proposto fica fora das migrações ativas.
