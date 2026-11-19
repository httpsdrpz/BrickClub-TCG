# Security & Performance Final — Prompts 09.1 / 09.2

**Estado vigente: seção 9, verificação Android 09.2.** As seções 1–8 preservam o histórico do hardening 09.1; não representam execução em dispositivo.

Data: 17/11/2026. Escopo: aplicativo existente, Expo 58.0.25, React Native 0.88.1, React 19.3, TypeScript 6.0.3. Sem redesign, remoção de Liquid Glass, Supabase, nova autenticação ou alteração da arquitetura de backend. Nenhum banco do usuário foi aberto/resetado pelos testes.

## Classificação

- **PASS**: verificado com sucesso no nível indicado pela evidência.
- **FAIL**: executado e falhou.
- **NOT TESTED**: sem evidência válida no ambiente necessário.
- **BLOCKED**: dependência externa impede a verificação.

PASS de teste em Node/Jest não comprova hardware, performance nativa ou publicação. Não há Critical confirmado. Dois novos achados Medium foram reproduzidos antes das correções; não foi detectado High ainda aberto na inspeção realizada. Isso não certifica ausência de vulnerabilidades.

## 1. Revalidação dos achados anteriores

Documentos lidos e confrontados com código/testes: `SECURITY.md`, `RELEASE_AUDIT.md`, `docs/QUALITY_AUDIT.md`, `docs/security/SECURITY_AUDIT.md`, `docs/performance/PERFORMANCE_AUDIT.md`, `docs/release/RELEASE_READINESS.md`; contratos em `SCANNER_ENGINE.md`, `SEARCH_ENGINE.md` e documentação de segurança futura em `docs/backend/RLS_SECURITY.md`. Esta última continua proposta sem validação cloud e não foi modificada.

| Achado / severidade | Arquivos afetados e evidência atual | Impacto no usuário | Correção / proposta | Verificação e estado |
| --- | --- | --- | --- | --- |
| SEC-01 / High, mitigado | `src/features/scanner/services/{image-header,image-preparation}.ts`: bytes <=20 MiB, cabeçalho <=256 KiB, <=24MP, dimensão <=10000 antes do decoder | Imagens extremas poderiam causar grande alocação/crash | Manter limites, validar cabeçalho e dimensões reais | PASS lógico: JPEG/PNG real, falso/truncado, dimensões extremas, fechamento de handle; memória real NOT TESTED |
| SEC-02 / Medium, mitigado | `src/shared/errors.ts`, providers nativo/web e hook de busca usam catálogo de mensagens/fallback | Erros brutos poderiam revelar SQL/caminhos/conteúdo | Não encaminhar `Error.message` arbitrário | PASS: testes com mensagens privadas; erros continuam visíveis |
| SEC-03 / Medium, mitigado e complementado | `src/data/local/club-schema.ts` valida versão e PKs de tabelas; faltava validar PK da própria `brick_schema` | Metadados duplicados poderiam ocultar versão futura | Nova correção descrita abaixo; rejeitar antes de selecionar versão | PASS: teste falhou antes e passou depois, preserva versões 1/99 e nenhuma tabela de coleção é criada |
| SEC-04 / Medium, mitigado | `src/app/_layout.tsx` não exige URL remota no startup | URL opcional inválida bloqueava app offline | Validar somente no uso de rede | PASS: teste offline-config com configuração inválida |
| SEC-05 / Medium, mitigado | `app.json` ATS sem cargas arbitrárias/rede local/exceções HTTP | Exceções ampliavam superfície de rede iOS | Manter HTTPS em release, revisar dev-client separadamente | PASS configuração introspect; build/execução iOS NOT TESTED |
| PERF-01 / Medium, mitigado | `src/features/club/provider.tsx` suspende intervalo de 30s em background e remove listener/timer | Rede/bateria desnecessárias fora de foco | Manter foreground gating | PASS teste de 90s em background e cleanup; bateria NOT TESTED |
| PERF-02 / Medium, mitigado | `src/features/scanner/components/scanner-frame.tsx`, screen/hook: câmera e linha só ativas quando apropriado | Uso de recursos e captura duplicada/tardia | Lifecycle, locks, epoch, deadlines e cleanup existentes | PASS testes de background, saída, resposta tardia, recaptura; hardware NOT TESTED |
| PERF-03 / Medium, mitigado | `src/shared/ui/brick/glass.tsx`: tint nos cards, blur topo sem nesting, fallback opaco | Blur repetido poderia aumentar custo GPU | Preservar efeito visual com fallback leve e movimento reduzido | PASS estrutural: um blur onde seriam três; GPU/FPS NOT TESTED |
| QUAL-01 / High, mitigado | `src/features/club/service.ts`: leitura/alteração de quantidade/fila dentro de transação e serialização por escopo | Concorrência poderia perder cópias ou criar operações falsas | Manter delta ±1, limites 0–999 e rollback | PASS: concorrência, limites, falha de disco e fila em SQLite real |
| QUAL-02 / High, mitigado | `src/features/club/integrity.ts`: valida cards/entries/preferences/session e referências | JSON inválido poderia corromper estado persistido | Validar antes de gravar/usar; preservar cache inválido para recuperação | PASS: duplicados, referências, quantidades e sessão inválidas |
| QUAL-03 / Medium, parcial | `src/data/local/database.ts` permite retry de abertura; provider libera telas locais antes de sync, mas conta continua busy durante tentativa inicial | Ações de conta podem aguardar timeout de rede | Recovery de conexão já implementado; reavaliar separação de busy no próximo trabalho autorizado | PASS retry/local loading; latência da conta permanece, guest não depende de servidor |
| QUAL-04 / Medium, mitigado | Schema versionado/transacional; migração aditiva, índice covering do histórico | Reset ou migração parcial perderia coleção | Rejeitar formato incompatível, nunca resetar | PASS: rollback, PKs, versão futura, arquivo reaberto e preservação |
| QUAL-05 / Medium, mitigado | Hook scanner e `image-preparation.ts`: deadlines, cache escopado, ownership e limpeza de abandonados >24h | Picker preso/cache de fotografias abandonadas | Manter recuperação e exclusão somente de arquivos conhecidos | PASS lógica; encerramento forçado no aparelho NOT TESTED |
| QUAL-06 / Medium, verificado | Tokens atuais preservam #0B0B0D/#19191C/#FF6B00; glass usa fallbacks existentes | Inconsistência visual | Nenhum redesenho; manter tokens existentes | PASS inspeção e testes de design; sem comparação visual física nesta fase |
| QUAL-07 / Medium, mitigado | `src/features/library/provider.web.tsx` persiste antes de publicar estado | Quota podia aparentar sucesso de salvamento | Manter gravação antes de atualizar UI e mensagem segura | PASS teste QuotaExceededError; distribuição mobile usa SQLite |
| QUAL-08 / Low, histórico | `.env.example` atual documenta configuração pública/opcional; startup guest não depende dela | Instrução obsoleta induzia configuração desnecessária | Manter orientação de uso offline | PASS inspeção; nenhum segredo real presente nesse arquivo |

## 2. Correção nova e arquivos modificados

**FINAL-01 — Medium / integridade de migração.** Reproduzido com `brick_schema(component TEXT, version INTEGER NOT NULL)` sem PK e duas linhas `club` com versões 1 e 99. Antes, a migração resolvia com sucesso ao selecionar a primeira linha. Agora consulta `PRAGMA table_info(brick_schema)` e exige PK única `component` e coluna `version` antes da leitura. Falha clara, transação revertida, nenhum reset ou tentativa de corrigir dados ambíguos automaticamente. Recuperação manual de banco legado malformado continua necessária.

**FINAL-02 — Medium / estabilidade de entrada.** `ReferenceCollection` chamava `searchLocalCards` durante render sem capturar `SearchInputError`. Colar 1000 caracteres reproduziu exceção em `collection-screen.tsx` e falha no teste de navegação. Agora o campo usa o limite existente de 160 caracteres e há uma saída defensiva com mensagem segura e ação para limpar busca/filtros (inclusive para eventos programáticos, caracteres de controle ou metadados de filtro inválidos). Não se alterou a validação do motor para aceitar entradas inválidas. O erro não modifica a coleção e a UI usa os mesmos componentes aprovados.

Arquivos desta passagem:

- `src/data/local/club-schema.ts`: validação de metadados acima.
- `tests/unit/collection-integrity.test.ts`: regressão reproduzida e teste adicional guest → quantidade/favorito → fechar provider/SQLite → reabrir → verificar → alterar offline. Usa SQLite real em arquivo descartável, mocks somente para plataforma SecureStore/crypto e abertura via adaptador.
- `src/features/reference/screens/collection-screen.tsx`: limite de entrada e estado de falha recuperável, sem redesenhar a tela.
- `tests/integration/official-screens.test.tsx`: reprodução de busca colada inválida e recuperação por limpar filtros, exercitando o motor e a navegação.
- `SECURITY.md` e `SCANNER_ENGINE.md`: corrigidas descrições históricas de galeria, numeração Magikarp e persistência, sem modificar a UI.
- `docs/security/SECURITY_AUDIT.md`, `docs/release/RELEASE_READINESS.md`: apontamento para esta revalidação.
- `docs/release/SECURITY_PERFORMANCE_FINAL.md`: este gate.

Nenhuma nova otimização foi aplicada por especulação. Índices, busca, glass e animações do hardening anterior foram revalidados. Nenhuma dependência adicionada/atualizada nesta passagem.

## 3. Segurança e release gate por categoria

| Categoria | Status | Evidência | Questão restante | Ação recomendada |
| --- | --- | --- | --- | --- |
| Credenciais/config pública | PASS | Inspeção de 82 arquivos src/config, padrões de chave privada/public-secret; nenhum match. Só `.env.example` na raiz; SecureStore nativo, token web em memória | Scan limitado não examina histórico Git (não há repo) nem constitui detector universal | Revisar ambientes EAS e artefato antes de distribuição pública; nunca embutir server secrets |
| SQL / isolamento local | PASS | Parâmetros vinculados; nomes PRAGMA de constantes; testes de input SQL e namespaces | Sandbox local não equivale a RLS/autorização remota | Preservar escopos; não alegar criptografia SQLite |
| Migrações / integridade | PASS | PK/version guard, transação, rollback, duplicatas e reabertura em arquivo real | Banco incompatível requer recovery explícito | Fazer backup antes de qualquer intervenção; nunca resetar |
| Permissões Android configuradas | PASS | Expo introspect: CAMERA/INTERNET; microfone/storage amplo/overlay/VIBRATE bloqueados; allowBackup=false | Manifest final/diálogos físicos ainda precisam revisão | Inspecionar APK instalado e testar negar/conceder |
| Permissões iOS configuradas | PASS | Câmera e picker, sem microfone; ATS restrito | SecureStore gera descrição Face ID padrão apesar de não haver `requireAuthentication`; revisar texto no build iOS | Ajustar configuração de privacidade quando preparar distribuição iOS; não é solicitação biométrica ativa |
| Imagens / arquivos | PASS | Cabeçalho e limites, cache boundary, ownership, handle fechado, descarte testados; scanner sem HTTP/upload | Decoder/memória, orientação, HEIC convertido pelo picker e exclusão efetiva em hardware | JPEG/PNG suportados; erro recuperável para demais formatos; testar iPhone/Android |
| Logs / erros | PASS | Sem console em src; mensagens permitidas/fallback, stack não exibido | Diagnóstico operacional futuro deverá continuar sem fotos/segredos | Manter política de logs mínima |
| Dependências / compatibilidade Expo | PASS | npm audit: 0 reportadas; Expo Doctor 20/20 | Auditoria é temporal, não prova ausência de vulnerabilidades inéditas | Repetir ao mudar lockfile/gerar release |
| Rede offline guest | PASS | Novo teste com fetch recusado não realiza chamadas; scanner/busca locais; artes demonstrativas embarcadas | Modo conectado legado faz requisições explícitas e imagens de catálogo conectado podem ser remotas | Não alegar todo catálogo conectado disponível offline; não enviar fotos |
| Error boundary / recuperação | PASS | Root ErrorBoundary usa mensagem segura/retry; testes de erro de câmera/busca/gravação | Crash nativo/OOM não é capturado por boundary React | Testar interrupções reais e falta de espaço |
| Entradas inválidas da coleção | PASS | FINAL-02 reproduzido; campo limitado e erro capturado localmente com recuperação | Filtros vindos de catálogos futuros também precisam respeitar contrato do motor | Manter validação na borda e não encaminhar erros arbitrários |
| Liquid Glass / movimento | PASS | Fallbacks, blur sem nesting, timers/listeners removidos, reduced motion testado | Fluidez e GPU reais sem medição | Profile release em aparelho modesto |
| Fluxo completo em dispositivo | NOT TESTED | Testes de navegação/câmera simulada e persistência real são evidências separadas | Sem aparelho/emulador conectado | Executar roteiro abaixo no APK atual |
| Build Android atual | BLOCKED | Build interno submetido ao EAS com chave existente congelada; `IN_QUEUE` às 14:24 UTC / 11:24 BRT de 17/11/2026 | Nenhum artefato atual disponível; compilação nativa não comprovada | Reconsultar job e verificar APK após conclusão, sem confundir com APK histórico |
| Build/execução iOS | BLOCKED | Bundle iOS exportado; host Windows sem Xcode/dispositivo/signing validado nesta fase | Não há IPA atual comprovado | Preparar build e testar iPhone em fase própria |
| Assets/licenças/distribuição | BLOCKED | Registro de marca aprovado vazio; assets de referência documentam licença pendente; app.json sem ícone/splash oficiais | Impede afirmar pronto para lojas | Receber originais e validar direitos/declarações de privacidade antes de publicação |

A descrição Face ID e os assets ausentes são pendências de configuração/distribuição; não foram tratados como exploração Critical/High. Fotos de scanner não são anexadas às entradas da coleção nem sincronizadas.

## 4. Jornada crítica

| Etapa | Evidência automatizada | Estado no dispositivo |
| --- | --- | --- |
| Abrir / Home / navegar Scanner | Expo Router integration + offline-config | NOT TESTED |
| Permitir/negar câmera / indisponível | Scanner-engine com API nativa simulada, settings/retry/manual | NOT TESTED |
| Capturar / preview / repetir / sair | Locks, resposta tardia, erro, cleanup e background testados com câmera simulada | NOT TESTED |
| Buscar nome/número / sem resultado | Busca real, zeros, colisões por set, paginação, concorrência/cancelamento | NOT TESTED |
| Detalhes / adicionar / favorito | Testes de navegação com provider isolado; coleção SQL real em testes próprios | NOT TESTED |
| Fechar/reabrir / confirmar / repetir offline | Novo teste com provider real e arquivo SQLite reaberto, quantidade e favorito preservados, fetch não chamado | NOT TESTED |

Roteiro físico: instalar build atual limpo e sobre uma instalação de teste com coleção existente; executar as 12 etapas do pedido em modo avião, negar/conceder permissões, alternar background, capturar novamente, testar disco cheio quando viável e confirmar mensagens de falha. Repetir após encerramento do processo. Usar dados de teste e não desinstalar uma instalação com dados reais sem backup.

## 5. Testes desta execução

| Comando | Resultado | Evidência local |
| --- | --- | --- |
| `npm run typecheck` | PASS | `dist/final091-typecheck.log` |
| `npm run lint` | PASS | `dist/final091-lint.log` |
| `npm test -- --silent --json --outputFile=dist/final091-tests.json` | PASS: 167 testes / 25 suítes | `dist/final091-tests.json`, 125,157s na execução final |
| Regressão antes da correção | FAIL esperado: migração ambígua resolvia ao invés de rejeitar; teste de restart passou | `dist/final091-regression-before.log`; corrigido, suíte final PASS |
| Regressão de entrada antes da correção | FAIL esperado: SearchInputError durante render da coleção com texto colado longo | `dist/final091-collection-input-before.log`; corrigido, suíte final PASS |
| `npm run test:api` | Primeira tentativa FAIL por `connect EACCES 127.0.0.1`; repetição PASS 1/1 | `dist/final091-api.log`, `dist/final091-api-retry.log`; sem alteração de backend/teste |
| `npm run test:dev` | PASS 4/4 | `dist/final091-dev.log` |
| `npm audit --json` | PASS: 0 vulnerabilidades reportadas | `dist/final091-dependencies.json` |
| `npm exec -- expo-doctor` | PASS 20/20 | `dist/final091-doctor.log` |
| `npm exec -- expo config --type introspect --json` | PASS | `dist/final091-config.json` |
| `expo export --platform android --max-workers 2 --no-bytecode` | PASS, bundle gerado | `dist/final091-android.log`, `dist/final091-android/metadata.json` |
| `expo export --platform ios --max-workers 2 --no-bytecode` | PASS, bundle gerado | `dist/final091-ios.log`, `dist/final091-ios/metadata.json` |

Não houve atualização automática de dependências. Expo Doctor foi executado via npm exec, fora das dependências do produto. Nenhum teste usa API remota real de cartas/preços.

## 6. Performance

Host: Windows 10.0.26200 x64, Intel i7-1185G7 @3.00GHz, 8 processadores lógicos, ~16,87GB RAM, Node 24.21.0. Não é emulador nem celular. Benchmark sintético não abre o banco do usuário.

Execução final após Jest/Metro terminarem, sem esses trabalhos concorrentes, em `dist/final091-search-isolated.json`. Fixtures sintéticas de 100/1000/10000/50000 cartas, página de 24 resultados; duas rodadas de aquecimento e seis medidas. Os valores de mediana/P95 seguem o script existente (amostra central superior e maior amostra de seis); amostragem pequena, sem intervalo estatístico. O total inclui filtragem/ordenação e yields, não renderização. Não são benchmarks mobile.

| Cartas | Nome mediana/P95 (ms) | Número exato mediana/P95 (ms) | Vazia aquecida mediana (ms) | Construção do índice (ms) |
| --- | --- | --- | --- | --- |
| 100 | 0,479 / 0,514 | 0,014 / 0,015 | 0,006 | 4,101 |
| 1000 | 3,382 / 5,540 | 0,021 / 0,026 | 0,002 | 9,469 |
| 10000 | 43,777 / 46,730 | 0,178 / 0,179 | 0,002 | 81,524 |
| 50000 | 222,575 / 225,602 | 1,478 / 2,229 | 0,002 | 367,158 |

Com 50 mil: primeira busca por nome 232,619ms, por número 1,257ms, vazia 242,332ms. Delta de heap JS após GC de 21,33MB para índice/caches, sem imagens/memória nativa. Ainda há custo relevante para catálogo grande e primeira ordenação. Não se promete fluidez de um frame nesses casos; medir antes de expandir o catálogo instalado.

`dist/final091-db-isolated.json`: SQLite em memória, 20 mil linhas sintéticas de histórico / 10 mil no escopo, 10 aquecimentos e 60 medidas, retorna 10 linhas. Sem índice covering: mediana 2,1552ms/P95 2,9561ms e TEMP B-TREE; com índice existente: 0,0046ms/0,0053ms, sem sort temporário. Reproduz benefício de plano já implementado, não nova mudança nesta fase nem IO de celular.

A rodada inicial `dist/final091-search.json` coincidiu com Jest/Metro e não é usada como comparação controlada com o Prompt 09. O relatório anterior contém antes/depois e custo adicional de índice/heap; não houve mudança de busca nesta fase. O benchmark final isolado é evidência de execução atual, não uma promessa de melhoria em aparelhos.

| Métrica em dispositivo | Status | Motivo |
| --- | --- | --- |
| Cold startup | NOT TESTED | Sem aparelho/emulador/release instalado |
| Carregamento da coleção | NOT TESTED | Testes de persistência não medem render/IO mobile |
| Scanner startup | NOT TESTED | Sem câmera real |
| Memória nativa/GPU | NOT TESTED | Heap Node não representa decoder/câmera/blur |
| Frame drops / bateria | NOT TESTED | Sem profiling nativo |
| Tamanho APK atual | NOT TESTED | Aguarda artefato atual |

## 7. Build Android

Configuração preservada: package/bundle ID `com.brickclubtcg.app`, preview internal, developmentClient=false, buildType=apk. Produção ainda usa perfil básico; não há submissão às lojas. `.easignore` exclui `.env*`, bancos, signing local, dist/outputs e backend. npm de cloud fixado em 11.19.0 pelo hook existente, sem major upgrade nesta etapa.

Build atual: `78290f6f-6516-422b-a9de-ad99d04acdf6` (inclui ambas as correções e foi submetido após os 167 testes passarem). Tentativas desta passagem `3aa271c3-7640-47b9-b5dc-72c597412972` e `f569bb6b-0520-4b7c-b9b2-ca5c6a7b2c92` foram canceladas em fila por estarem desatualizadas durante a auditoria. Chave remota preservada com `--freeze-credentials`. APK histórico `cef4fbe2-9937-4b7f-a4b7-07f57115f615` não valida o código atual. Nenhum segredo/URL assinada de log deve entrar neste relatório.

Última verificação: **17/11/2026, 14:24 UTC / 11:24 BRT**, status **IN_QUEUE**, sem `artifacts.buildUrl`. O job foi criado às 14:09 UTC e permanece ativo; nenhuma loja foi acessada para publicação. Não há APK atual gerado/baixado nem tamanho/assinatura/manifest final verificados nesta passagem. A fila externa impede concluir a validação nativa agora; nenhuma falha de compilação foi observada porque a compilação ainda não iniciou.

Consultar o ID informado pelo EAS CLI autenticado; não divulgar URLs privadas da build ou do artefato. A submissão aceita não equivale a APK produzido. Evidência em `dist/final091-build-current.json` (contém metadados privados de build e não deve ser publicado integralmente). `dist/final091-source-evidence.json` registra hashes de oito arquivos de código/config/testes; os hashes continuaram idênticos após submissão e validação. Logs/artefatos locais estão excluídos do arquivo EAS.

## 8. Pendências e decisão desta verificação

1. Aguardar conclusão do job externo e confirmar que existe artefato `.apk` do build atual. Se falhar, analisar erro real antes de alterar dependências.
2. Verificar tamanho, manifesto/permissões, identificador, modo release e assinatura do APK; não usar o APK histórico como evidência dessas correções.
3. Instalar e executar a jornada física em modo avião, inclusive restart, câmera/permissões, falhas de gravação e retorno do background.
4. Medir startup, coleção, scanner, memória e frames em release, registrando aparelho/Android/dataset; preparar iPhone separadamente.
5. Resolver assets/licenças/privacidade antes de qualquer distribuição pública. SQLite em claro no sandbox e limites de memória para grandes imagens/catálogos continuam riscos documentados, sem criptografia caseira ou garantias de FPS.

As duas falhas novas estão corrigidas e os 167 testes, typecheck, lint, diagnósticos e bundles passaram. Ainda falta artefato Android atual instalável, bloqueado pela fila externa. O gate é negativo por esse motivo, sem declarar o aplicativo production-ready nem tratar ausência de hardware como teste aprovado. Esta decisão vale para a evidência acima; precisa de nova verificação quando o build terminar.

Gate histórico 09.1: **NOT READY FOR DEVICE TESTING**. O vocabulário e a decisão vigentes do Prompt 09.2 estão abaixo.

## 9. Prompt 09.2 — Android release verification

Build consultada exclusivamente: **78290f6f-6516-422b-a9de-ad99d04acdf6**. Duas consultas autenticadas ao EAS foram realizadas nesta passagem; a última ocorreu em **17/11/2026 às 14:40:43 UTC / 11:40:43 BRT**. Resultado: **IN_QUEUE**, sem URL de artefato APK ou application archive. Criada às 14:09:24 UTC; metadado de atualização ainda 14:09:29 UTC. Não houve indicação de ERRORED ou CANCELED para este job. Fila não é falha de compilação; a conclusão permanece dependente do serviço externo.

### Evidências e bloqueios

| Verificação | Status | Evidência nova / limite | Próxima ação |
| --- | --- | --- | --- |
| Status da build alvo | PASS (consulta) / BLOCKED (conclusão) | EAS retorna IN_QUEUE; não há artefato atual | Aguardar e consultar novamente o mesmo ID, sem abrir build duplicada |
| Plataforma, perfil e distribuição | PASS — metadados | ANDROID / preview / INTERNAL | Confrontar com logs e binário quando FINISHED |
| Package ID | PASS — metadados; APK NOT TESTED | EAS informa com.brickclubtcg.app | Ler manifesto do APK atual e confirmar pacote instalado |
| Versão / versionCode | PASS — metadados; APK NOT TESTED | EAS informa 0.1.0 / 1 | Conferir binário; versão repetida sozinha não identifica o código |
| Arquivo APK / tamanho / SHA-256 | BLOCKED | Sem artefato disponível; não foi feito download | Baixar localmente o artefato deste job, registrar bytes e hash; não expor URL privada |
| Assinatura / certificado | NOT TESTED | Sem APK; Java/apksigner não detectados no PATH/caminhos usuais verificados | Executar verificação de assinatura e conferir fingerprint público esperado; não exportar chave privada |
| Permissões finais / SDK / release | NOT TESTED | Configuração/introspect anterior não substituem manifesto compilado | Inspecionar manifesto efetivo, min/target SDK, backup/cleartext e debuggable |
| Development client | PASS — intenção de configuração; APK NOT TESTED | eas.json preview mantém developmentClient=false e buildType=apk | Verificar variante/logs/manifesto e abertura sem Metro; não afirmar comprovação binária ainda |
| Correspondência com fonte submetida | PASS — continuidade local limitada; APK NOT TESTED | Os oito hashes de src/config/testes do snapshot de submissão continuam iguais | Vincular build ID, download, hash e sessão; código empacotado ainda indisponível |
| Instalação em Android real | NOT TESTED | Sem APK atual e sem ADB/aparelho disponível para execução | Instalar em ambiente de QA identificado após validação estática |
| Jornada física e persistência | NOT TESTED | Roteiro de 15 etapas preparado; nenhum passo físico executado | Executar e anexar resultados observados, sem usar testes simulados como PASS físico |
| Performance nativa | NOT TESTED | Sem aparelho, Android/dataset de ensaio preenchidos ou medidas válidas | Seguir plano de cold startup, scanner, busca, coleção, memória e Liquid Glass |

Evidência sanitizada: `dist/final092-build-evidence.json`. Resposta bruta em `dist/final092-build.json` permanece local e excluída do upload; não publicar integralmente, pois respostas de build podem conter URLs privadas/assinadas. Nenhum APK histórico foi utilizado como evidência do código atual. Não foram solicitados novo build, cancelamento, publicação, instalação de dependências ou alteração de arquitetura nesta fase.

Ferramentas: ADB/Java/keytool/jarsigner não encontrados no PATH. Verificados também os caminhos usuais `C:\Users\pedro\AppData\Local\Android\Sdk\platform-tools\adb.exe`, `...\Sdk\build-tools`, Android Studio JBR, Program Files Java e Eclipse Adoptium; não encontrados. Não se presume que essa busca limitada inventarie todo o computador. APK Analyzer/apksigner precisarão de ambiente Android SDK apropriado para a etapa de binário.

### Roteiro e medições preparados

`docs/release/ANDROID_DEVICE_TEST_PLAN.md` contém as 15 etapas solicitadas, resultados esperados, campos de dispositivo/Android/dataset, verificação estática do APK e plano de amostragem em release. Instalação limpa é restrita ao ambiente de QA sem acervo real; nenhuma instrução usa reset/pm clear para corrigir dados. Startup de processo não é confundido com interatividade; tempo de busca inclui debounce quando medido na interface. Memória nativa e frames não são inferidos de benchmarks Node.

Nenhum novo número de performance foi produzido nesta fase. Os benchmarks desktop e os 167 testes do Prompt 09.1 continuam históricos; não foram repetidos, pois esta passagem alterou somente documentação e evidências locais de consulta. Os oito hashes conferidos permaneceram iguais, mas não constituem varredura de todos os arquivos ou prova de instalação.

Arquivos de entrega 09.2: este relatório atualizado e `docs/release/ANDROID_DEVICE_TEST_PLAN.md` criado. Nenhum arquivo de aplicação, navegação, backend, banco, design ou configuração de build foi alterado. Nenhum APK/URL privada foi publicado ou compartilhado; nenhum teste físico foi marcado como PASS.

### Gate vigente

| Gate | Decisão atual | Motivo |
| --- | --- | --- |
| READY FOR DEVICE TESTING | Não atingido | APK atual indisponível; assinatura/manifesto/instalação não verificados |
| READY FOR INTERNAL DISTRIBUTION | Não atingido | Além do artefato, falta jornada física e evidência de funcionamento/persistência offline |
| NOT READY | Aplicável | Verificação da release bloqueada pela fila externa, sem afirmar falha do aplicativo |

**Próxima ação:** reconsultar esta mesma build. Se IN_QUEUE/IN_PROGRESS, manter espera e registrar a nova consulta; se FINISHED, verificar o artefato e iniciar o roteiro físico; se ERRORED, analisar a causa nos logs privados; se CANCELED, registrar a justificativa real. Não trocar por APK histórico, publicar nas lojas ou avançar para Supabase/Liga Pokémon.

**NOT READY**
