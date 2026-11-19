# Android real — verificação da release 09.2

Build alvo exclusivo: `78290f6f-6516-422b-a9de-ad99d04acdf6`. Pacote esperado: `com.brickclubtcg.app`. Perfil esperado: `preview`, internal, APK release, sem development client. **Nenhum teste físico deste roteiro foi executado.** Não usar APK histórico para preencher resultados.

## 1. Identificação da sessão

Preencher antes de instalar/medir:

| Campo | Registro atual |
| --- | --- |
| Testador / data / fuso | PENDENTE |
| Fabricante / modelo | PENDENTE |
| Android / API / patch de segurança | PENDENTE |
| RAM / espaço livre / taxa de atualização | PENDENTE |
| Estado de bateria / temperatura / economia de energia | PENDENTE |
| Build EAS | 78290f6f-6516-422b-a9de-ad99d04acdf6 |
| APK: nome local / tamanho em bytes / SHA-256 | PENDENTE: artefato indisponível na consulta |
| Certificado: SHA-256 / verificação de assinatura | PENDENTE |
| Versão instalada / versionCode / pacote | PENDENTE; metadados esperam 0.1.0 / 1 / com.brickclubtcg.app |
| Tipo de instalação | PENDENTE: limpa em aparelho/perfil de QA ou atualização preservando dados |
| Catálogo: versão, IDs, idiomas e quantidade de registros | PENDENTE; conferir seis registros demonstrativos embarcados |
| Coleção: cartas únicas / cópias / favoritos iniciais | PENDENTE |
| Rede e permissões iniciais | PENDENTE |

Instalação limpa deve ocorrer em ambiente de QA sem acervo real. Não desinstalar nem limpar dados de uma instalação com coleção existente para obter um resultado limpo. Teste de atualização/preservação exige registrar a linha de base e um procedimento de recuperação antes de qualquer ação destrutiva. Nenhum comando de limpeza de dados faz parte deste roteiro.

## 2. Verificação do APK antes do teste

Quando o EAS terminar, baixar somente o artefato associado ao ID acima para armazenamento local restrito. Não compartilhar URL assinada, logs integrais, chaves ou APK externamente. Registrar tamanho real, SHA-256, data de download e ID da build. Metadados de EAS e `eas.json` são evidências de intenção/proveniência; não substituem inspeção do binário.

Com Android SDK/Java disponíveis, executar os comandos abaixo sobre o **mesmo arquivo**, conservando os códigos de saída. São comandos planejados, **não executados nesta fase**; `APK_ATUAL.apk` é um placeholder.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath 'APK_ATUAL.apk'
(Get-Item -LiteralPath 'APK_ATUAL.apk').Length
apkanalyzer apk summary 'APK_ATUAL.apk'
apkanalyzer manifest permissions 'APK_ATUAL.apk'
apkanalyzer manifest debuggable 'APK_ATUAL.apk'
apkanalyzer manifest min-sdk 'APK_ATUAL.apk'
apkanalyzer manifest target-sdk 'APK_ATUAL.apk'
apkanalyzer manifest print 'APK_ATUAL.apk'
apksigner verify --verbose --print-certs 'APK_ATUAL.apk'
```

Conferir pacote/versão/código, SDK mínimo compatível com o aparelho, `debuggable=false`, componentes e permissões efetivas. Comparar com a configuração auditada: câmera e internet previstas; microfone, armazenamento amplo e overlay não devem surgir sem justificativa. Revisar também permissões transitivas, backup e cleartext no manifesto final. Usar [APK Analyzer oficial](https://developer.android.com/tools/apkanalyzer) e [apksigner verify](https://developer.android.com/tools/apksigner); não reassinar nem modificar o APK. Uma assinatura válida prova integridade criptográfica, mas a identidade do signatário exige comparar o fingerprint com o certificado público esperado, sem exportar a chave privada.

Para development client: conferir perfil/gradle variant/logs de build, dependências/manifesto final e ausência de launcher ou dependência de Metro ao abrir em modo avião. `debuggable=false` isoladamente não comprova ausência de development client. O campo local `developmentClient=false` ainda precisa ser confrontado com o artefato.

Para código submetido: manter ligação build ID → arquivo baixado → SHA-256 → sessão de teste; conferir o snapshot `dist/final091-source-evidence.json` e metadados/logs do upload. Os oito hashes locais estavam iguais na consulta 09.2, mas isso sozinho não prova o conteúdo de um APK ainda inexistente. Não inferir correspondência apenas por versão 0.1.0/1, que pode se repetir entre builds. Instalação real é uma evidência separada de estrutura/assinatura válidas.

## 3. Jornada funcional — Android físico

Usar dados de QA e registrar resultado observado, screenshot/vídeo sem dados sensíveis e identificador da evidência. PASS exige execução observada; FAIL exige registrar erro; falta de aparelho/artefato é NOT TESTED ou BLOCKED, nunca PASS.

| # | Ação | Resultado esperado | Status atual |
| --- | --- | --- | --- |
| 1 | Instalar o APK atual em ambiente de QA limpo | Instalação aceita; pacote/versão conferidos; sem substituir acervo real inadvertidamente | NOT TESTED |
| 2 | Abrir pelo ícone, sem Metro/backend | Home carregada; catálogo demonstrativo identificado; nenhum bloqueio de conta/rede | NOT TESTED |
| 3 | Navegar Home → Buscar → Coleção → Perfil → Scanner | Rotas e voltar funcionam; safe areas/controles acessíveis | NOT TESTED |
| 4 | Negar câmera no primeiro pedido | Sem crash; explicação e identificação manual acessíveis; não solicitar microfone/storage amplo | NOT TESTED |
| 5 | Conceder câmera pela ação disponível ou configurações | Prévia traseira pronta; captura só habilita após readiness | NOT TESTED |
| 6 | Capturar carta, rever, usar foto e repetir captura; testar toques rápidos | Uma captura por vez; preview correto, recaptura recuperável e foto permanece local; nenhuma identificação automática inventada | NOT TESTED |
| 7 | Buscar por nome, por exemplo Magikarp; testar também consulta sem resultado | Correspondência coerente no catálogo instalado; sem resultado mantém edição possível | NOT TESTED |
| 8 | Buscar por número 203/193 e confirmar manualmente a carta | Número/coleção corretos; zeros e total não confundem cartas; detalhes abrem | NOT TESTED |
| 9 | Adicionar uma cópia pelos detalhes e abrir Coleção | Quantidade sobe de Q0 para Q0+1 somente após gravação; falha não simula sucesso | NOT TESTED |
| 10 | Favoritar a carta e consultar Favoritos | Estado e lista coerentes, sem duplicação | NOT TESTED |
| 11 | Encerrar processo do aplicativo, sem limpar dados | Processo termina; banco e coleção permanecem | NOT TESTED |
| 12 | Reabrir e conferir carta, quantidade e favorito | Q0+1 e favorito preservados após restart real | NOT TESTED |
| 13 | Ativar modo avião e confirmar Wi-Fi/dados desligados | Ambiente efetivamente offline, sem proxy/Metro | NOT TESTED |
| 14 | Repetir busca por nome/número, detalhes, adicionar/remover uma cópia e favorito; reabrir | Catálogo instalado e alterações persistem; ausência de preço não vira valor inventado | NOT TESTED |
| 15 | Background/retorno em Home, Scanner e durante captura | Câmera desativada fora de foco; retomada ou erro recuperável; sem disparo duplicado, travamento ou falso sucesso | NOT TESTED |

Complementos: permissão permanentemente negada → configurações → retorno; hardware de flash presente/ausente; picker cancelado/arquivo inválido; busca colada longa e limpar filtros; redução de movimento/transparência; falta de espaço em ambiente descartável; atualização sobre instalação de QA com quantidade/favorito existentes. Fotografias do teste não devem entrar nos relatórios compartilhados ou em serviços externos.

## 4. Medição em release

Usar o APK atual, sem debugger/Expo Go/Metro. Registrar modelo, Android, refresh rate, dataset, condições térmicas e amostras brutas. Baseline inicial é o catálogo realmente instalado (esperado: seis demonstrativos) e a coleção montada pela UI de QA. Se outro dataset for usado, registrar origem/tamanho; não injetar fixtures sintéticas no acervo do usuário.

| Métrica | Procedimento proposto | Registro obrigatório | Resultado atual |
| --- | --- | --- | --- |
| Cold startup de processo | 10 aberturas com processo encerrado; separar primeira abertura e aberturas subsequentes; não limpar dados/cache para simular cold start | Tempo de primeiro frame e tempo até Home utilizável separadamente; logs ou trace e amostras | NOT TESTED |
| Abrir Scanner | Com permissão já concedida, 10 ciclos Home → Scanner → prévia pronta; sessão inicial com pedido de permissão separada | Início no toque/fim na prévia utilizável; erro/timeout se ocorrer | NOT TESTED |
| Busca | 10 repetições de nome e 10 de número; medir último input/submit → resultados utilizáveis; registrar debounce incluído e primeira consulta separada | Texto, quantidade de resultados, rede, tempos brutos, mediana e máximo | NOT TESTED |
| Coleção | 10 entradas na tela; separar cold/retorno e quantidade de cartas/cópias | Toque → cards e controles utilizáveis; dataset exato | NOT TESTED |
| Memória | Após idle em Home, com Scanner pronto, após captura, e após 10 ciclos captura/retorno; coleta a cada checkpoint | PSS/RSS disponíveis, unidade, estado, tempo e tendência; não confundir com heap Node | NOT TESTED |
| Liquid Glass | Roteiro de 30s com scroll, tabs, modal e Scanner, repetido 3 vezes; repetir com movimento reduzido | Trace/frame timeline, taxa real do display, frames lentos e pausas; distinguir UI/GPU de JS | NOT TESTED |

Cold/warm e primeiro frame/fully drawn são métricas distintas; não converter `am start -W` em tempo de interatividade sem evidência correspondente. Referência: [inicialização Android](https://developer.android.com/topic/performance/issues/launch-time). Uma gravação de tela serve para estimativa visual e tem overhead; manter ensaio de fluidez sem gravação para comparação, não prometer FPS por inspeção visual.

Diagnósticos opcionais com ADB disponível, salvando apenas evidências técnicas revisadas:

```text
adb devices
adb shell getprop ro.product.model
adb shell getprop ro.build.version.release
adb shell getprop ro.build.version.sdk
adb shell cmd package resolve-activity --brief com.brickclubtcg.app
adb shell am force-stop com.brickclubtcg.app
adb shell am start -W -n COMPONENTE_CONFIRMADO
adb shell dumpsys meminfo com.brickclubtcg.app
adb shell dumpsys gfxinfo com.brickclubtcg.app reset
adb shell dumpsys gfxinfo com.brickclubtcg.app framestats
```

Substituir `COMPONENTE_CONFIRMADO` pelo componente realmente resolvido. Não usar `pm clear`, reset de banco ou desinstalação como preparação de medição. `gfxinfo` não cobre sozinho todos os caminhos de renderização; complementar com tracing de sistema/Perfetto quando disponível. Referências: [dumpsys](https://developer.android.com/tools/dumpsys), [renderização Android](https://developer.android.com/topic/performance/issues/render). Nenhum desses comandos foi executado em dispositivo nesta passagem.

## 5. Critérios de decisão

- **NOT READY**: build pendente/erro/cancelamento, ou artefato atual sem verificações essenciais. Registrar motivo sem transformar fila em falha.
- **READY FOR DEVICE TESTING**: APK atual disponível e verificações estáticas essenciais/proveniência aprovadas, sem bloqueio conhecido que impeça iniciar QA. Instalação e jornada físicas ainda precisam ser executadas; não afirmar que já foram aprovadas.
- **READY FOR INTERNAL DISTRIBUTION**: artefato aprovado e jornada real, restart/offline/câmera executados em dispositivo identificado, sem bloqueadores Critical/High; evidência e limitações de performance registradas e revisão de autorização/licenças para o público interno concluída. Não equivale a produção ou lojas.

Gate atual e evidências de build: `docs/release/SECURITY_PERFORMANCE_FINAL.md`. Todos os campos de medição permanecem sem números até execução válida.
