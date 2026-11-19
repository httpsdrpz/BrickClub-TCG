# Readiness Android / iOS — Prompt 09

17/11/2026. **Ainda não declarar release pronta.** Nenhuma publicação ou conexão nova com backend foi realizada. Design, navegação, armazenamento local e contratos existentes preservados.

Revalidação mais recente e status do novo build: `docs/release/SECURITY_PERFORMANCE_FINAL.md` (Prompt 09.1). As tabelas deste documento registram a execução anterior, não substituem esse gate.

## Evidência automatizada

| Verificação | Resultado |
| --- | --- |
| `npm run typecheck` | Passou |
| `npm run lint` | Passou |
| `npm test -- --silent --json --outputFile=dist/hardening-tests-final.json` | 164/164 testes, 25/25 suítes |
| `npm run test:api` / `npm run test:dev` | 1 / 4 testes passaram |
| Auditoria npm | Zero vulnerabilidades conhecidas reportadas |
| Expo Doctor | 20/20 |
| `expo export --platform android --max-workers 2 --no-bytecode` | Passou; bundle em dist/hardening-android |
| `expo export --platform ios --max-workers 2 --no-bytecode` | Passou; bundle em dist/hardening-ios |
| Expo config introspect | IDs preservados: com.brickclubtcg.app; Android CAMERA/INTERNET, backup desabilitado; ATS iOS sem exceção HTTP |

Logs e exportações de bundles ficam em `dist/hardening-*`. Exportar bundle não comprova compilação nativa, instalação, permissões ou câmera real. APK histórico EAS `cef4fbe2-9937-4b7f-a4b7-07f57115f615` consta FINISHED, mas precede este hardening e **não comprova estas correções**. Não foi solicitado novo build cloud nesta etapa.

## Segurança e integridade

Metadados limitados antes de decodificar fotos; sanitização de erros; validação de versão e PK sem reset; índice aditivo e timer suspenso em background. SQL parametrizado e operações de coleção/filas testadas; falha de gravação não vira sucesso. Nenhum dado existente foi apagado. Tokens nativos no SecureStore; coleção local em SQLite dentro do sandbox, sem alegação de banco criptografado.

## Offline

Testes exercitam startup sem configuração remota, busca local, persistência e falhas. Scanner usa câmera local e identificação assistida; não há IA automática nem upload. O percurso completo em **modo avião, com encerramento/reabertura do aplicativo instalado**, continua pendente. Não confundir ausência de catálogo/preço com falha do aplicativo.

## Bloqueios Android

- Compilar/instalar build do código atual; verificar permissões negadas/concedidas, captura, repetir foto, galeria, background/retorno e câmera indisponível.
- Percorrer captura → busca assistida → detalhes → salvar → reiniciar → editar/favoritar/remover, sem internet; verificar recuperação de escrita interrompida.
- Medir startup, memória, lista grande, blur e frames em aparelho modesto com build release. Host não dispõe de SDK/ADB/Java para comprovar.
- Conferir manifest final, target SDK/requisitos vigentes das lojas e comportamento real de backup no artefato nativo.

## Bloqueios iOS

- Build assinado, instalação e testes em iPhone (Windows sem Xcode neste host).
- Verificar ATS, picker, câmera, safe areas, lifecycle/memória, redução de movimento e comportamento do blur em versões suportadas.
- Revisar descrições de privacidade geradas pelos plugins; Face ID padrão do SecureStore não é funcionalidade usada. Desenvolvimento LAN em dev-client precisa configuração restrita própria.

## Antes de distribuir

- Resolver assets oficiais de logo/estrela, ícone e splash sem redesenhar marca; validar tamanhos no build.
- Confirmar direito de redistribuir imagens/dados de terceiros; catálogo demonstrativo deve continuar identificado. Não há preços fictícios adicionados.
- Revisar política de privacidade e declarações de dados Google Play/App Store conforme comportamento real, incluindo serviço opcional legado.
- Revalidar auditoria de dependências na data do build; conferir ambiente público sem segredos e exclusões de arquivo EAS.
- Guardar evidências de aparelhos/versões, resultados e artefato instalado. Somente depois avaliar distribuição interna; aprovação das lojas não foi solicitada nem obtida.

Relatórios relacionados: `docs/security/SECURITY_AUDIT.md` e `docs/performance/PERFORMANCE_AUDIT.md`. Arquitetura de backend/readiness anterior não foi modificada; nenhuma fase posterior iniciada.
