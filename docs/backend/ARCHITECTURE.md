# Arquitetura — auditoria antes da implementação (Prompt 10)

## Estado observado
Expo 58 / React Native 0.88 / TypeScript strict. A UI usa LibraryContext/LibraryProvider. O adaptador nativo traduz Card (features/club/service.ts) para CatalogCard (features/official/types.ts); o adaptador web já usa localStorage. A busca possui CardCatalogRepository, CardSearchQuery/Result e LocalCardCatalogRepository, com índice em memória sobre o catálogo local carregado. O scanner devolve cardId e confirmação manual, sem reconhecimento remoto.

SQLite brickclub-tcg.db: club_cache guarda cards/entries JSON por user_id; club_queue guarda deltas idempotentes de quantidade; club_preferences guarda favoritos e preferências; club_recent guarda histórico; brick_search_history guarda pesquisas. brick_schema versiona a migração aditiva de club-schema.ts. Inicialização guest usa __brick_local_guest_v1__, mantém dados separados das contas e não cria operações remotas. Quantidades já são transacionais, limitadas e validadas.

Existem autenticação e sincronização LEGADAS para um servidor Node no repositório. Não são Supabase e não serão ativadas, testadas contra rede, substituídas ou ampliadas nesta fase. A preparação nova não importa um SDK remoto e não chama synchronize/request. Uso local guest permanece sem login. A UI existente continua intacta.

## Lacunas verificadas
CatalogCard é um modelo de leitura legado, com setId opcional e idiomas/raridades textuais; não há relação normalizada de variantes. Nome, número e ID legado não provam identidade de impressão. Entradas atuais não possuem UUID/timestamps próprios: a referência estável é scope + cardId. Não existe serviço real de preços, licença de dados aprovada ou conexão Supabase. A fila legada não é um protocolo completo de sincronização multiaparelho.

## Limites da preparação
Reutilizar os contratos de catálogo e os modelos atuais, adicionando tipos relacionais onde faltam. Adaptador de coleção deve delegar ao SQLite existente; identidade composta legada deve ser marcada como tal e nunca enviada como UUID remoto. Timestamps originais desconhecidos permanecem null. SQL futuro fica em drafts, fora da migração executável atual. Configuração ausente não pode bloquear startup offline.

## Arquitetura alvo
UI → serviços de aplicação → interfaces de repositório → adaptadores locais → futura camada de sincronização → serviços Supabase. A implementação remota é um stub indisponível, com erro explícito. Injeção simples monta os adaptadores locais sem qualquer cliente de rede. Catálogo estático, preços dinâmicos e coleção privada possuem ciclos e políticas distintos.

## Implementação preparada após a auditoria
Tipos em src/domain; adapters/config/matching/cache em src/data/readiness. localServices é um ponto de composição opcional, sem trocar o provider visual atual. A adoção futura deve acontecer nesse limite e no LibraryProvider, sem alterar cada tela. Nenhum novo mecanismo de coleção ou migração automática foi criado. Leitura/favorito do adaptador usam transações no mesmo SQLite.
