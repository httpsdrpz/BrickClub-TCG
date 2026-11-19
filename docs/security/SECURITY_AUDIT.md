# Auditoria de segurança — Prompt 09

Inspeção inicial antes das correções. Sem redesign, novos serviços ou mudanças na arquitetura de backend preparada no Prompt 10.

| ID | Severidade | Evidência inicial |
| --- | --- | --- |
| SEC-01 | High (estabilidade/memória) | image-preparation.ts aceita imagem de até 20MB sem limite de pixels; getSize com dimensões enormes pode chegar ao preview |
| SEC-02 | Medium | providers nativo/web e hook da busca exibem Error.message arbitrário, incluindo erros de SQLite, JSON e provedores |
| SEC-03 | Medium | migrateClubSchema aceita versão não numérica sem rejeição explícita e valida colunas sem verificar PKs |
| SEC-04 | Medium | RootLayout valida configuração remota mesmo no fluxo local, podendo impedir startup offline com variável opcional inválida |
| PERF-01 | Medium | ClubProvider mantém intervalo de sync de 30s quando app está em background |
| PERF-02 | Medium | ScannerFrame anima em loading/permissão negada/background, independentemente de câmera pronta |
| PERF-03 | Medium | GlassSurface habilita blur iOS em todos os cards e não restringe efeitos aninhados |

Não há Critical confirmado nesta inspeção. Isso não comprova ausência de vulnerabilidades. Fotos não possuem upload no scanner; SQL de usuário é parametrizado; tokens nativos usam SecureStore; namespace guest não inicia rede/sync. Dependências, configuração nativa e release ainda serão revalidados. Não houve reprodução de OOM em dispositivo, profiling nativo ou teste físico até aqui.

## Resultado — 17/11/2026

Os itens acima foram mitigados no código e cobertos por testes focados. Não houve alteração de backend, identidade visual, contratos remotos ou exclusão de dados.

| Item | Arquivos / correção | Evidência e risco residual |
| --- | --- | --- |
| SEC-01 | `scanner/services/image-header.ts`, `image-preparation.ts`: inspeção limitada a 256KB, JPEG/PNG, máximo 24MP e dimensão 10000; validação antes do decoder, fechamento do handle e limpeza de temporários | Testes com cabeçalhos reais, truncados, formato disfarçado, dimensão excessiva e orientação. Cabeçalho não autentica imagem: decoder nativo ainda valida; 24MP ainda exige memória. JPEG com metadados além do limite pode ser recusado |
| SEC-02 | `shared/errors.ts`, providers club/web e hook de busca: mensagens permitidas e fallbacks seguros | Testes impedem exposição de SQL, caminhos e tokens; falhas continuam visíveis, sem sucesso simulado |
| SEC-03 | `data/local/club-schema.ts`: rejeita versão inválida/futura e PK incompatível antes de avançar | SQLite real em testes preserva registros legados e versão inválida. Corrupção exige recuperação explícita, nunca reset automático |
| SEC-04 | `app/_layout.tsx`: configuração remota opcional não bloqueia inicialização local | Teste de startup local com configuração remota inválida; validação permanece ao usar rede |
| SEC-05 / Medium | `app.json`: removidas exceções HTTP/local de ATS iOS | Expo introspect confirma arbitraryLoads=false, localNetworking=false e exceptions={}. Expo Go tem configuração própria; development build com LAN precisa revisão específica |
| PERF-01–03 | Provider suspende timer em background; scanner anima só com câmera pronta; glass evita blur aninhado/por tile e respeita background/movimento reduzido | Testes de lifecycle, timers, efeitos e acessibilidade; GPU/bateria em aparelho pendentes |

### Superfície inspecionada

Expo 58.0.25, RN 0.88.1, React 19.3 e TypeScript 6.0.3. SQL de entrada parametrizado; cache e fila locais separados por usuário; guest não envia dados. SQLite contém coleção em claro dentro do sandbox, sem alegação de criptografia. Tokens nativos ficam no SecureStore; token web em memória. Não foram encontrados segredos privados nos arquivos de configuração inspecionados; `.env.example` contém contratos públicos/placeholders. Isso não é varredura de histórico Git (não disponível).

Câmera não envia fotos; seleção de imagem usa fluxo do picker. Android introspect declara CAMERA e INTERNET, bloqueia microfone, armazenamento amplo, overlay e VIBRATE; backup=false. iOS contém descrição de biblioteca e descrição Face ID padrão do SecureStore: não há chamada de autenticação biométrica neste fluxo; revisar textos/necessidade no build iOS final. Permissões físicas ainda não verificadas.

Não há logs de fotos/credenciais adicionados. `.easignore` exclui ambientes, bancos, chaves, relatórios locais e artefatos. Cliente embarcado não é lugar para segredos. Integração opcional legada preservada; nenhuma integração nova ou telemetria adicionada.

### Validação

- TypeScript e lint passaram; Jest: **164 testes / 25 suítes**, todos passaram.
- Testes adicionais existentes: API 1 e configuração de desenvolvimento 4 passaram, sem modificação do backend.
- npm audit: **0 vulnerabilidades conhecidas reportadas** nesta execução; sem upgrades automáticos. Expo Doctor: **20/20**.
- Evidências locais em `dist/hardening-tests-final.json`, `hardening-dependencies.json`, `hardening-expo-doctor.log`, `hardening-expo-config.json`.

### Riscos pendentes

Revalidação posterior: `docs/release/SECURITY_PERFORMANCE_FINAL.md` (Prompt 09.1). A validação da PK da própria tabela `brick_schema` foi complementada e uma exceção de busca inválida na coleção foi corrigida, ambas após regressões reproduzidas; testes atuais: 167/167. Os resultados abaixo são históricos do Prompt 09.

Sem certificação de segurança ou release. Testar permissões, interrupção de captura/gravação, reinício e modo avião no APK atual e em iPhone; revisar licenças dos dados/imagens e assets oficiais antes da distribuição. Conta opcional pode aguardar timeout inicial de rede; guest permanece independente. Banco local precisa backup/recovery cuidadosamente projetado antes de qualquer migração futura.
