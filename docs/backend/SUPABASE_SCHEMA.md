# Proposta Supabase PostgreSQL — não aplicada

Os rascunhos sql/0001_schema.draft.sql e sql/0002_rls.draft.sql são versionados, mas não são importados pelo aplicativo nem executados. Usam schema isolado brick, que ainda precisaria de decisão e configuração de exposição no futuro PostgREST. Nenhum projeto Supabase foi criado.

| Entidade | Chaves/relações e validação |
| --- | --- |
| catalog_sets | UUID, nome, série, liberação de leitura licenciada, timestamps |
| catalog_cards | UUID, FK set, número textual não único, nome, raridade, índices set/número e nome |
| catalog_variants | UUID, FK card, idioma, finish, printing_reference; unique por impressão explícita |
| user_collections | UUID, FK auth.users, owner obrigatório; unique(id,owner_id) |
| collection_entries | UUID, FK composta coleção/owner e variante/card, condição, quantidade 0–999, favorito, revisão e tombstone |
| price_sources | autorização, atribuição, permissões de exibição/cache e intervalos contratuais; sem segredos |
| price_snapshots | variante, condição, fonte, moeda, tipo asking/completed_sales, preços bigint, observação e obtenção |
| catalog_versions | origem/versão únicos, checksum e schema_version |
| sync_metadata | PK owner/device, cursor opaco, schema e último sucesso |
| catalog_identifiers | IDs externos verificados por entidade/provedor; exatamente uma FK set/card/variant |
| provider_variant_mappings | vínculo verificado preço/provedor/variante/condição, sem dedução por nome |
| sync_operations | UUID idempotente, owner/device/seq únicos, hash de payload e revisão aplicada; escrita apenas servidor |

Índices cobrem coleção por owner/revisão e preços por variante/condição/moeda/fonte/tempo. Timestamps de atualização são mantidos por trigger SECURITY INVOKER. Referências usam ON DELETE RESTRICT, evitando cascatas destrutivas; exclusão de conta/dados exige fluxo explícito revisado antes de integração. Zero de quantidade exige tombstone; linhas ativas exigem quantidade positiva.

Clientes não recebem escrita de catálogo, preços, comprovantes de sincronização ou quantidade. Alterações de quantidade usarão a futura transação collection-sync, com autenticação verificada, ownership, revisão e idempotência. Favorito pode ser atualizado diretamente apenas pelo dono e apenas na coluna permitida.

## Migração e recuperação
1. Backup verificável do SQLite fechado; nunca sobrescrever o original.
2. Validar JSON, IDs duplicados, referências e totais. Erro interrompe upgrade, preservando arquivos.
3. Executar futuramente o draft local aditivo de identidade, gerar UUIDs via plataforma e preencher com parâmetros. Datas originais permanecem desconhecidas.
4. Criar aliases catálogo legado → canônico, resolver variantes e manter pendências sem cotação exata.
5. Só após consentimento preparar cópia do guest para owner autenticado; não fundir namespaces silenciosamente.
6. Validar contagens/quantidades/favoritos e conservar backup/aliases; troca por versão compatível deve ser atômica.

O draft local foi exercitado em SQLite de teste para comprovar preservação/idempotência do DDL. Não foi habilitado na migração atual do app. PostgreSQL/RLS ainda precisam de execução em ambiente local descartável compatível; não há prova de execução SQL remota ou produção.
