# Offline catalog foundation — Prompt 10.1

## Auditoria antes da implementação

Modelos existentes: `CatalogCard` e alias `PokemonCard`; `PokemonSet`, `CardVariant` e `CatalogVersion` já definidos no domínio. Busca: `LocalCardCatalogRepository`, com índices por número e cache limitado, paginação e filtros de set/idioma. Detalhes usam o mesmo objeto e ID da busca. Não criar outro modelo de carta de apresentação.

SQLite atual: `club_cache` guarda cards/entries JSON por escopo, `club_preferences` guarda favoritos; alterações transacionais e migração club v1. Não substituir esse armazenamento. Os seis registros embarcados são demonstração, com arte de referência separada; não são um catálogo de produção licenciado.

Mudança mínima planejada: metadados opcionais de identidade no modelo existente, filtros de variante no motor atual e tabelas aditivas de pacotes/sets/cartas/versão ativa. Adaptador de catálogo instalado implementa a interface atual. Nenhuma importação/startup automático ou alteração de UI/EAS/backend. A composição de produção permanece desativada até haver fonte aprovada.

## Implementação

- `CatalogCard`/`PokemonCard` mantidos: `canonicalCardId`, `variantId` e `printing` opcionais para compatibilidade com registros legados. Para um pacote de produção são obrigatórios por derivação do `CardVariant` explícito; `card.id === variant.id` identifica uma variante, não apenas um nome/número.
- IDs internos de produção em namespaces `brick:card:`, `brick:variant:` e `brick:set:`, opacos, ASCII minúsculo, até 100 caracteres. Não são gerados de nome/numeração. A política de lowercase é interna; IDs externos em `providerIdentifiers` são preservados e nunca convertidos/interpretados como IDs canônicos automaticamente.
- `SqliteCatalogStore`: valida/instala arquivo revisado, devolve snapshot ativo e resolve IDs históricos. Migração aditiva `offline_catalog=1`, independente de `club=1`, sem reescrever coleção, favoritos ou fila.
- `InstalledCardCatalogRepository`: implementa `CardCatalogRepository`, delega busca a `LocalCardCatalogRepository`. Mantém um índice por versão ativa e compartilha carregamento concorrente; nova busca após instalação detecta troca de versão. Uma busca já iniciada pode terminar com o snapshot anterior; não mistura registros de versões.
- Busca atual preservada, com filtros opcionais `canonicalCardId`, `variantId`, `printing`. Nome, número exato, set, idioma, ordenação e paginação continuam no mesmo motor; números impressos e zeros não são regravados.

## Separação e integração

O adaptador instalado lê **somente produção**; vazio significa catálogo vazio, sem fallback implícito para demo. As telas atuais continuam usando seus seis registros demonstrativos, claramente identificados. O importador não é chamado no startup, não existe botão novo e nenhum dado foi importado no banco do usuário.

A ativação futura ocorre na composição de serviços, usando `InstalledCardCatalogRepository` pela interface existente. Antes de conectar o catálogo instalado à snapshot da UI, compor os cards ativos com snapshots/IDs referenciados pela coleção; resolver cartas retiradas da versão nova por `getById`, que consulta versões anteriores. Não substituir a snapshot da coleção por uma lista de busca ativa. O fluxo de adicionar exige guardar a referência/snapshot da variante no contrato de coleção existente; esta fase não modifica o fluxo visual nem ativa uma fonte ainda sem licença.

Não se afirma que o aplicativo já exibe um catálogo real ou que basta importar um arquivo para trocar automaticamente as telas. A fundação/importação e o adaptador estão funcionais e testados; ativação na aplicação depende de dados autorizados e validação de integração/volume. Nenhuma reescrita de UI, scanner ou busca é necessária para consumir o contrato preparado.

## Benchmark executado

Comando: `node --expose-gc scripts/measure-catalog.cjs`; evidência: `dist/catalog-benchmark.json`. Windows 10.0.26200 x64, Node 24.21.0, i7-1185G7 @3.00GHz, 8 CPUs lógicas, RAM 16,87GB. Sem Jest/Metro concorrentes. Fixtures sintéticas com sets, números, dois idiomas e dois acabamentos; quatro variantes por identidade base. Nenhuma carta real, imagem, rede ou banco do usuário.

Três aquecimentos + 11 amostras por consulta, primeira página de 24; mediana e P95 por nearest rank (amostragem pequena). Construção medida separadamente; heap após GC exclui alocação inicial das fixtures e inclui índice/estruturas JS. Números em ms, heap em MB decimais:

| Registros | Construção | Número exato mediana / P95 | Nome mediana / P95 | Delta heap índice |
| --- | --- | --- | --- | --- |
| 1000 | 41,860 | 0,166 / 0,606 | 9,608 / 24,129 | 0,935 |
| 10000 | 263,605 | 0,290 / 0,520 | 83,535 / 101,273 | 6,607 |
| 50000 | 1065,568 | 1,289 / 1,533 | 353,222 / 404,867 | 26,836 |

Em 50 mil, primeira busca por número: 2,706ms; primeira por nome: 463,970ms. Heap total do processo após consultas: 77,69MB; RSS: 291,46MB (incluem fixtures, compilador TS e runtime, não só índice). As consultas de nome retornam muitas correspondências; não são equivalentes a uma busca rara. Resultados não são comparação controlada com benchmarks anteriores, que usavam outras fixtures.

**Não são medições mobile.** Construção síncrona de 50 mil documentos e ordenação genérica ainda custam tempo significativo; não garantir inicialização fluida/FPS ou memória segura em aparelhos modestos. Importação integral, tempo de IO SQLite e refresh do índice de 50 mil em Android/iOS: NOT TESTED. Antes de ativar dataset grande, medir esses caminhos em release e decidir entre preparação assíncrona/índices locais adicionais conforme evidência, sem otimização especulativa nesta fase.

## Validação e arquivos

Os testes novos usam SQLite real, em memória e arquivo temporário isolado, com SHA-256 real do Node na borda do Expo. Exercitam variantes, autorização/checksums, import inválido, versões, rollback, conservação de referências e restart/offline. A autorização de fixture não é uma licença real nem foi inserida no registro padrão do aplicativo.

Validação: **186/186 testes em 26 suítes passaram**, incluindo 19 casos novos de catálogo; TypeScript e ESLint passaram. Evidências: `dist/catalog-tests.json`, `dist/catalog-tests.log` (107,038s), `dist/catalog-typecheck.log`, `dist/catalog-lint.log`, `dist/catalog-validation-summary.json`. Os apontamentos iniciais de tipagem/lint foram corrigidos antes da entrega; expectativas não foram relaxadas para aceitar dados inválidos.

Cobertura nova: colisões de número em sets distintos, zeros preservados, idioma/printing/ID exatos, paginação, ausência de variante, formatos inválidos, licença não autorizada, ambos os hashes, mudança de versão e cache, imutabilidade/revisão antiga, ID reassociado, colisão com legado, falha de disco com rollback, quantidades/favoritos/fila preservados e SQLite reaberto sem fetch. Não foram executados import de volume real, medições Android/iOS ou validação de licença de terceiros. Não houve motivo para repetir testes de backend, diagnosticar dependências inalteradas ou modificar builds nesta fase.

Arquivos criados: `src/data/catalog/{contracts,validation,sqlite-catalog,installed-repository}.ts`, `tests/unit/offline-catalog.test.ts`, `scripts/measure-catalog.cjs` e os três documentos desta pasta. Alterados: `src/features/official/types.ts`, `src/features/search/types.ts`, `src/features/search/services/local-search.ts`. Total: 12 arquivos de entrega. Nenhuma dependência, `app.json`, `eas.json`, package/lock ou build foi alterado.

Estado: **fundação local implementada e validada automaticamente**; fonte real/ativação de produção **BLOCKED por licença e integração de dados ainda não aprovadas**, desempenho mobile de grande volume **NOT TESTED**. Não iniciar importação real com as fixtures deste projeto. A arquitetura está preparada para receber um pacote revisado pelo contrato existente; não se declara catálogo de produção já disponível ou performance mobile comprovada.
