# Brick Club TCG — roadmap

## Fase 06 — Brick Search Engine V1
Implementado: motor local independente, nome e numeração normalizados, metadados explícitos, filtros combinados, seis ordenações, paginação, cancelamento lógico, grid virtualizado, estados de carregamento/erro/vazio, histórico local opcional e integração com scanner, detalhes e coleção existente.

A validação automatizada e os resultados da entrega estão em SEARCH_ENGINE.md. O catálogo demonstrativo continua limitado aos exemplos que já estavam no projeto. Nenhum preço foi criado.

## Pendências técnicas
- Validar em Android e iOS físicos: modo avião, teclado, leitor de tela, scroll, câmera, permissões, retomada e persistência após reiniciar.
- Validar com uma conta de teste já provisionada e o cache real; os testes de navegação usam um provedor isolado de teste, sem autenticação ou servidor.
- Receber catálogo real com variantes, idiomas, coleção, série e categoria explicitamente definidos. Não inferir campos ausentes.
- Medir buscas em catálogo grande e migrar o repositório para consulta indexada se necessário.
- Disponibilizar imagens locais licenciadas; imagens remotas não são baixadas pela busca.
- Receber arquivo original adequado da marca; a pendência anterior dos assets foi preservada.
- Reconhecimento automático offline continua em fase futura.

Prompt 07 não iniciado. Nenhuma integração de preços, marketplace ou novo backend foi adicionada.

## Prompt 10 — preparação de backend e dados

Contratos e adaptadores locais em src/domain e src/data/readiness. Repositório de catálogo existente ampliado com getBySet; coleção continua no SQLite original, com identidade legada estável explícita e datas/variantes desconhecidas não inventadas. Matcher/cache de preços e configuração pública estão isolados e desativados para uso remoto.

Schema PostgreSQL/RLS e migração local de identidade são drafts em docs/backend/sql; não habilitados nem aplicados a qualquer serviço. Não há Supabase SDK, projeto ou deploy novo. Integração futura depende de licença do provedor, mappings verificados, teste PostgreSQL/RLS local, consentimento guest-conta e migrações revisadas. Detalhes em docs/backend/INTEGRATION_CHECKLIST.md.
