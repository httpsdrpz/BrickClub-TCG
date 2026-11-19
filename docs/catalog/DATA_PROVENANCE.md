# Proveniência e permissões

Nenhuma fonte de catálogo real foi aprovada nesta fase. O registro de autorizações padrão é vazio. Não houve download de dados ou imagens. Não há Supabase, Liga Pokémon, scraping ou acesso a provedores.

Antes de qualquer importação real, registrar fonte, referência da licença/contrato, evidência local revisada, responsável/data e permissão explícita para redistribuir metadados, armazená-los offline e preservar metadados históricos de coleções. Escopo comercial exige permissão comercial. A declaração dentro do pacote não comprova direitos.

Os seis registros em `src/features/official/mocks/catalog.ts` continuam somente demonstrativos, separados do catálogo instalado. Os arquivos em `assets/cards` têm revisão de redistribuição pendente, conforme README existente; não são prova de autorização para um catálogo de produção.

Fixtures de testes e benchmarks são sintéticas, identificadas como tal, sem alegar serem cartas reais ou licença concedida por terceiros. Nunca instalá-las no banco do usuário.

## Gate implementado

`approvedCatalogSources` é uma lista vazia em `src/data/catalog/contracts.ts`. O caminho padrão nega importação antes de criar tabelas de catálogo. Para uma fonte futura, um responsável deve registrar `sourceId`, referência jurídica, evidência revisada, revisor/data e direitos de redistribuição, armazenamento offline e retenção histórica. Uso comercial exige autorização comercial verdadeira. A referência declarada no arquivo precisa corresponder à aprovação externa; JSON não pode aprovar a si mesmo.

O artefato também exige SHA-256 externo revisado. Esse hash verifica integridade contra o arquivo aprovado, não substitui revisão jurídica nem prova sozinho a identidade de um fornecedor. O pacote declara versão/source/checksum do conteúdo; checksums divergentes cancelam importação antes de gravar. A lista de grants injetada nos testes contém apenas autorização fictícia de fixture, nunca distribuída como licença real no aplicativo.

Versão 1 importa somente metadados e exige `image: ''`. Rejeita URLs de arte, data URIs e caminhos de arquivos, inclusive quando o arquivo declarar ter direitos. Não baixa, copia nem injeta artwork no catálogo. Arte licenciada futura requer um fluxo separado com evidência própria; esta fase não o implementa.

## Checklist obrigatório para qualquer fonte real

1. Identificar titular, dataset e canal autorizado de obtenção; guardar a versão dos termos/contrato e eventuais comprovantes de consentimento.
2. Confirmar redistribuição no aplicativo, armazenamento offline e snapshots históricos necessários para proteger coleções; documentar atribuição, território, limites e uso comercial aplicável.
3. Revisar identificadores de set/base/idioma/impressão, sem equiparar idiomas ou provedores por número. Resolver variantes ausentes antes de gerar o pacote.
4. Registrar responsável/data da análise e hash do artefato aprovado fora do arquivo importado. Não armazenar credenciais do fornecedor no app.
5. Validar atualização/retirada de licença e obrigações de retenção antes de automatizar qualquer atualização futura. Não apagar coleções para satisfazer uma atualização de catálogo.

Bloqueios atuais: nenhuma autorização de fonte, licença de redistribuição de catálogo real ou dataset de produção fornecido/verificado. Nenhum termo de uso de terceiro foi presumido, nenhuma API consultada e nenhum download realizado. As restrições das imagens de demonstração permanecem independentes da nova fundação.
