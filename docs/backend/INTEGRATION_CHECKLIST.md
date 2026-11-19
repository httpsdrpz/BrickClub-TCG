# Gate de integração — Prompt 10

Preparado nesta fase:
- Alias de PokemonCard/modelos atuais e tipos relacionais/financeiros explícitos.
- CardCatalogRepository existente ampliado com getBySet; índice local preservado.
- LocalCollectionRepository e composition root localServices delegando ao SQLite atual, sem login obrigatório nem sincronização iniciada pelo adaptador.
- Adaptadores remotos indisponíveis, config pública opcional sem SDK/cliente.
- Matcher e cache isolados; preços de fixture nunca chegam às telas.
- Drafts PostgreSQL/RLS, testes negativos SQL e migração local de identidade, sem deploy.

Antes de conectar, ainda obrigatório:
- Aprovar/licenciar catálogo, imagens e preços; obter acesso autorizado sem scraping e verificar condições de cache/frequência/atribuição.
- Resolver IDs, sets, idiomas, printings e condições; não converter IDs legados por parsing.
- Executar/revisar drafts e testes negativos em PostgreSQL LOCAL descartável compatível; validar concessões, RLS e fixtures Auth. Só depois elaborar migração remota separadamente autorizada.
- Implementar/validar sidecar UUID/timestamps e aliases de catálogo, com backup, rollback e recuperação; não inventar histórico.
- Aprovar o consentimento guest → conta e resolver conflitos por entidade; não migrar dados automaticamente.
- Definir quando conta é necessária para backup/sync/multi-device/recovery. Uso local continua livre de login. Auth legado existente não foi substituído por Supabase.
- Escolher owner/projeto/região e mecanismo de segredos somente em fase explicitamente autorizada; não preencher secret/service_role no cliente.
- Implementar adaptador futuro e injetá-lo num ponto de composição atrás dos contratos; manter UI/search/scanner sem imports Supabase.
- Validar limites de funções, ownership real, idempotência, replay, cursor, rate limiting e recuperação de rede.
- Definir cache persistente de preços separado, revogação e stale/offline licenciado; valores desconhecidos continuam ausentes.
- Rodar modo avião e reinicialização em aparelhos Android/iOS. Testes SQLite/Jest não certificam dispositivos ou RLS cloud.

Riscos de release herdados: originais adequados da marca/ícone/splash ainda pendentes, privacidade e direitos das imagens de referência precisam de revisão antes de distribuição pública. Nada foi publicado nesta fase. Documentação de readiness não é aprovação de segurança/lojas nem licença de dados.

## Validação executada nesta entrega

TypeScript e ESLint aprovados. Jest: 21 suítes, 143 testes aprovados, zero falhas; 22 casos novos cobrem contratos, identidade, colisões de set/número, idioma/printing/condição, ambiguidades, cache/freshness/revogação, config opcional, adapter indisponível e SQLite real. O draft local aditivo foi executado apenas no banco de teste e preservou dados existentes. RLS PostgreSQL: scripts negativos preparados, NÃO executados; psql/ambiente Supabase local não disponíveis. Nenhum serviço remoto foi conectado ou implantado. Nenhuma dependência foi adicionada.

A evidência completa da suíte está em dist/backend-readiness-verified.json. Testes de reinício do provider e reabertura SQLite não substituem a execução em dispositivo físico.
