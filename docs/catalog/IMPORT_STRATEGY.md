# Estratégia de importação local

Preparação explícita, sem importar dados reais: validar pacote versionado e autorização revisada, conferir SHA-256 externo, validar sets/variantes e identidade, gravar snapshot e trocar ponteiro ativo na mesma transação. Falha deve preservar a versão anterior e toda coleção.

Versões anteriores não serão apagadas automaticamente. IDs não serão derivados de nome/número. Mudança de identidade exige revisão/mapeamento explícito, nunca reatribuição silenciosa de ID. Banco de coleção e seus registros não serão reescritos pela importação.

Ativação de uma fonte real na aplicação depende de permissão verificada, arquivo aprovado e validação mobile de volume. Nenhum pacote real será introduzido nesta fase.

## Contrato v1

`CatalogPackage` reutiliza `CatalogVersion`, `PokemonSet`, `PokemonCard` e `CardVariant`. Campos: `kind='production'`, `revision` inteira positiva, `version`, `sets`, `records` (cada item com `card` e `variant`). `version.schemaVersion=1`, `installedAt=null` na entrada; data de instalação é gerada localmente após validação. Revisão é monotônica por fonte; não se compara versão lexicalmente ou por nome de expansão.

Cada variante declara ID próprio, ID da carta base, set canônico, número impresso, idioma, acabamento e `printingReference` explícito (string ou null). Acabamento ausente/unknown, idioma divergente, set ausente, duplicidade de ID/identidade ou schema desconhecido cancelam o pacote. Um mesmo card base pode ter variantes de idioma/acabamento, mas não pode ser reutilizado em outro set/número. A correspondência de variantes é declarada pelo pacote revisado, jamais inferida pelo nome. IDs externos permanecem metadados com estado de verificação próprio.

O número mantém a representação original (`025/198` não vira `25/198` no armazenamento). A normalização de zeros é usada apenas na busca/comparação de identidade, e não permite confundir coleções distintas. O total impresso pode ser menor que o número de uma carta secreta. IDs internos canônicos minúsculos evitam colisões de caixa; não impor essa regra aos IDs de fornecedores.

## Checksums e limites

1. Codificação de origem: JSON UTF-8 válido. Revisar seu SHA-256 e passá-lo em `CatalogImportApproval.artifactSha256`, fora do pacote.
2. `version.checksum` é SHA-256 UTF-8 de `JSON.stringify({sets: raw.sets, records: raw.records})`, nessa ordem externa, com ordem interna de propriedades preservada pelo produtor/parse JSON. Não é alegado um algoritmo universal de JSON canônico; o produtor deve usar exatamente essa serialização.
3. O importador confere ambos os hashes antes de abrir migração/transação de instalação. Não executa scripts do arquivo, não segue URLs e não inventa variantes ausentes.
   Esses hashes verificam o arquivo aprovado na entrada; não criptografam o SQLite nem comprovam resistência a adulteração do sandbox. Leitura instalada valida estrutura/identidades do pacote, sem alegação de autenticação criptográfica contínua do banco.
4. Limites v1: 32 × 1024 × 1024 unidades UTF-16 de texto JSON (não confundir com bytes), até 100 mil registros/10 mil sets/20 IDs externos por entidade, campos limitados e sem controles. Importação é integral em memória; dataset grande ainda requer profiling mobile e não possui garantia de caber em qualquer aparelho.

## Armazenamento e transação

Migração explícita e aditiva, acionada apenas pelo adaptador/importador:

| Tabela | Conteúdo / integridade |
| --- | --- |
| brick_catalog_versions | Versão imutável, fonte/revisão única, checksums, licença e timestamps |
| brick_catalog_sets | PK (version_id,id), FK para versão, metadados do set |
| brick_catalog_cards | PK (version_id,variant_id), identidade canônica/base, FK composta para set e snapshot validado |
| brick_catalog_state | Uma linha com ponteiro para versão ativa |

O esquema tem componente `offline_catalog=1` em `brick_schema`, separado de `club=1`. Metadados existentes são validados e versões futuras/incompatíveis são recusadas. PKs são verificadas; queries de entradas usam parâmetros. `foreign_key_check` é executado antes da ativação, sem presumir que o pragma global de enforcement já esteja ligado. Não se muda a configuração global de FK do banco existente.

A transação verifica versão existente, monotonicidade, fonte e histórico de identidades; grava versão/sets/cards e só então troca o ponteiro. Se falhar, rollback remove staging parcial e mantém a versão anterior. Uma leitura de histórico e uma de cache legado evitam N+1 de verificação por carta; inserções ainda são feitas por registro na transação, sem benchmark mobile de throughput nesta fase.

Mesmo ID de versão + mesmo hash de arquivo é idempotente; não reativa uma versão antiga. Mesmo ID com conteúdo diferente ou revisão antiga/duplicada é erro. Troca de fonte exige reconciliação explícita e não é automática. Reutilizar ID de variante/base com outra identidade é recusado. ID novo já usado no cache legado também é recusado, mesmo que o nome/número pareçam semelhantes: exige mapeamento revisado, não apropriação silenciosa.

## Coleção, recuperação e ativação futura

Importar nunca reescreve/exclui `club_cache`, `club_queue`, `club_preferences` ou quantidades/favoritos. Versões antigas ficam preservadas e `getById` prioriza a versão ativa, com fallback para o snapshot histórico mais recente de um ID retirado. Busca/paginação usam somente a versão ativa. Portanto remoção do catálogo ativo não equivale a exclusão da coleção.

O teste de integração prepara coleção legada e coleção com variante instalada, atualiza o catálogo retirando essa variante, compara os registros SQLite e verifica quantidade/favorito e nova alteração. Outro teste fecha e reabre um arquivo SQLite real sem rede. São dados descartáveis de teste; não houve acesso ao banco real do usuário.

Pacote inválido/erro de disco não exige restauração destrutiva. Guardar backup antes de intervenção manual; arquivo com schema corrompido exige recovery explícito. Não há GC de versões ou rollback manual automático; desenhar retenção/compactação autorizadas antes de atualizações frequentes, sem remover snapshots referenciados pela coleção. Atualizações de IDs/idiomas/printing exigem plano separado e testes de migração, nunca matching silencioso por número.

A aplicação atual não muda para o catálogo instalado automaticamente. A próxima ativação autorizada deve: revisar direitos/artefato, testar importação em banco descartável com volume real, conectar o adaptador pela interface existente, compor snapshots históricos para coleção/detalhes e validar scanner/busca/coleção offline. Não substituir a coleção local por um catálogo recém-importado. Nada disso inicia backend ou sincronização.
