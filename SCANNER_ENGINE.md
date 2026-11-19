# BRICK SCANNER ENGINE V1 — Prompt 04

## Executar

```powershell
npm start
```

Abra a aba central **Scanner** na experiência oficial padrão. Não inicie servidor, não configure API e não ative o modo conectado legado para este fluxo. No Expo Go, receba primeiro o bundle do Metro; depois, o scanner e a busca local podem ser exercitados sem internet. Um build instalado inclui seu JavaScript e não precisa do Metro.

## Versões verificadas

- Expo instalado: **58.0.25**.
- expo-camera instalado: **58.0.14**, compatível com o mapa do SDK 58 instalado.
- expo-file-system instalado: **58.0.13**, também compatível; já existia transitivamente e agora está declarado como dependência direta. Nenhuma biblioteca nova foi baixada.
- Não foi adicionado manipulador de imagens, modelo de IA ou biblioteca de visão computacional.

Foram consultadas as APIs oficiais de [Camera no SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/camera/) e [FileSystem no SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/), além das declarações TypeScript e plugins efetivamente instalados. A disponibilidade nativa é tratada por `onMountError` e timeout de inicialização; `CameraView.isAvailableAsync`, documentado para Web, não é presumido como uma capacidade nativa universal.

## Fluxo completo

1. O header **BRICK SCANNER** oferece Voltar. A tela solicita somente permissão de câmera, sob ação do usuário.
2. A câmera traseira abre ao conceder acesso. Captura só aparece após `onCameraReady`.
3. A moldura mantém proporção 63:88 dentro do espaço disponível, com quatro cantos laranja. Ela é apenas uma orientação visual.
4. O controle de flash usa o modo `on/off` do SDK; sua efetividade depende do hardware. Não é inventada uma detecção de capacidade de flash ausente na API pública utilizada.
5. Capturar bloqueia novos disparos, salva a foto somente no cache local, valida o arquivo e lê suas dimensões.
6. O preview oferece **Usar foto** e **Tirar novamente**. A câmera é desmontada durante o preview.
7. Usar foto abre **Identificação manual**. O usuário informa nome, número e total impresso da coleção. Também é possível começar manualmente sem câmera ou foto.
8. A busca consulta exclusivamente o catálogo local tipado. As condições informadas se combinam; zeros à esquerda são aceitos e cartas secretas podem ter número maior que o total. Ex.: Magikarp 203/193 corresponde ao catálogo demonstrativo; Psyduck 199/193 não é transformado em uma identificação inventada.
9. O usuário seleciona uma correspondência e toca em **Confirmar identificação**. Antes da seleção, confirmar está desativado. Editar os campos descarta candidatos e seleção anteriores.
10. O resultado mostra nome, numeração, coleção e a fotografia local, quando fornecida. Não carrega a imagem remota do catálogo.
11. **Ver detalhes** abre a rota existente com `offline=1`, desativando a imagem remota nessa apresentação. **Adicionar à coleção** usa o serviço local existente; a interface informa falha quando a gravação não é concluída.

O catálogo embarcado continua demonstrativo. Quantidades e favoritos usam persistência local SQLite na aplicação nativa; a fotografia não é salva como parte da coleção. Testes de restart SQLite não substituem verificação de reinício em dispositivo.

## Contratos e separação

`src/features/scanner/types.ts` define `PreparedCardImage`, `ManualCardQuery`, `CardRecognitionEngine`, `CardRecognitionResult` e os estados de interface.

```ts
interface CardRecognitionEngine {
  recognize(imageUri: string): Promise<CardRecognitionResult>;
}
```

O resultado admite `identified`, `uncertain`, `not_found`, `unsupported` e `error`. `ManualRecognitionEngine.recognize` retorna **unsupported** para fotografia local: não examina pixels. O estado `identified` só é produzido após confirmação explícita de um candidato local e indica `method: 'manual'`. Não há confiança ou graduação fabricada.

`prepareCardImage(imageUri)` é independente da tela e retorna URI local, largura, altura, bytes, MIME type, `temporary: true` e `cropped: false`. Aceita JPEG/PNG locais dentro do cache do app, valida até 20 MiB, inspeciona no máximo 256 KiB de cabeçalho e limita resolução a 24 MP e cada dimensão a 10000 antes de consultar o decoder nativo. O decoder confirma dimensões, permitindo orientação invertida. Não faz upload, recorte, reconhecimento, conversão base64 ou leitura de EXIF para o resultado. O enquadramento não garante que exista uma carta na foto.

## Estados e recuperação

- `CameraLoading`: loading até a prévia ficar pronta, com saída manual sempre disponível.
- `CameraPermissionDenied`: solicitar acesso ou abrir configurações se não for mais possível perguntar.
- `CameraReady`: câmera traseira pronta e captura habilitada.
- `Capturing`: captura única protegida por ref; controles de captura/flash ficam bloqueados.
- `ImagePreview`: fotografia local, usar ou refazer.
- `ManualIdentification`: campos validados, candidatos, seleção e confirmação.
- `IdentificationNotFound`: “Carta não encontrada no catálogo disponível”, mantendo campos editáveis.
- `IdentificationResult`: confirmação manual e integração com detalhes/coleção.
- `ScannerError`: mensagem segura, tentar câmera novamente ou continuar manualmente.

Há limites de tempo para a inicialização da câmera (12 s), captura (20 s), leitura de metadados (10 s), pedido de permissão (30 s) e abertura de configurações (10 s). Respostas antigas de capturas são ignoradas e seus arquivos descartados depois de troca de tela ou cancelamento. O botão Voltar continua disponível. O timer de inicialização é cancelado ao sair da tela; o listener de ciclo de vida é removido na desmontagem. Operações nativas já iniciadas podem terminar depois de sair, sob limite de tempo e sem atualizar a tela antiga.

## Privacidade e ciclo de vida

- Nenhum HTTP, upload, servidor, login, serviço de preços ou modelo de IA é acionado pelo novo motor.
- O resultado e o detalhe aberto a partir do scanner não usam imagens HTTP. A arte do catálogo disponível em outras telas permanece uma referência remota opcional da fase anterior.
- Não é solicitado acesso à galeria, microfone ou armazenamento externo pelo scanner. O plugin da galeria permanece para preservar o código legado, sem invocação neste fluxo.
- Não há logs de fotografias, URIs ou erros nativos sensíveis. Erros de câmera e preparação são convertidos em mensagens genéricas.
- Fotos são temporárias; não são salvas na biblioteca de fotos, copiadas para documentos ou persistidas no acervo.
- Ao refazer, sair da aba, abrir detalhes ou colocar o app em segundo plano, o fluxo tenta excluir somente os arquivos exatos que registrou como saída da própria câmera.
- A limpeza valida o limite do cache e a titularidade do arquivo. Ela não percorre nem apaga pastas, documentos ou arquivos de outros recursos. Falhas de exclusão são tratadas sem travar a interface; arquivos remanescentes continuam temporários e sujeitos à limpeza do cache pelo sistema. Encerramento forçado do processo também pode deixar cache temporário.
- A câmera não fica montada fora de foco, em segundo plano, na revisão da foto ou na identificação manual. O flash é desligado no estado local ao sair da captura.

## Correção de configuração nativa

A configuração anterior de `expo-image-picker` usava `cameraPermission: false`, o que adicionava um bloqueio global de câmera no Android e removia sua descrição no iOS. Foi substituída pela mesma justificativa aprovada de câmera já usada por `expo-camera`. Microfone continua desativado, e reconhecimento de códigos de barras foi desabilitado no plugin, pois não é usado nesta versão.

A introspecção do Expo confirmou `android.permission.CAMERA` sem marca de remoção, `RECORD_AUDIO` marcado para remoção e `NSCameraUsageDescription` presente, sem `NSMicrophoneUsageDescription`. Um APK/IPA ou development build existente precisa ser **reconstruído** para receber mudanças de configuração nativa. O Expo Go possui seu próprio manifesto.

## Verificações e teste físico

```powershell
npm run typecheck
npm run lint
npm test -- --testTimeout=15000
npm exec -- expo config --type introspect --json
npm exec -- expo export --platform all --no-bytecode --output-dir dist/scanner-engine-v1
```

Os testes automatizados simulam as APIs nativas e verificam permissões, pronto/indisponível, captura, preview, nova captura, confirmação manual, ausência de correspondência, edição/validação, adição à sessão, detalhes offline, erro, bloqueio de duplicata, resposta tardia e descarte no background. Testes específicos de preparação validam metadados e rejeitam caminhos remotos, fora do cache e travessia de diretórios; a limpeza recusa arquivos não registrados.

Ainda exigem aparelho físico Android/iOS: preview e foco real, fotografia/orientação e dimensões efetivas, disponibilidade do flash, diálogos nativos, ida/volta às configurações, retomada após interrupção, modo avião, desempenho/memória, exclusão no cache real e acessibilidade. Exportar JavaScript não valida hardware nem produz um APK/IPA.

## Pendências

- Logo e estrela originais continuam ausentes: o registro `brandAssets` e seus componentes foram preservados, sem gerar substitutos.
- O catálogo local continua pequeno e demonstrativo. Não há identificação visual, autenticação, conservação ou graduação da carta.
- Reconhecimento automático offline futuro requer implementação do contrato, modelo local adequado, avaliação com dataset real, política de confiança/abstenção, pré-processamento validado e testes de desempenho. Nenhum modelo pesado foi adicionado.
- O estado atual de hardening e suas evidências estão em `docs/release/SECURITY_PERFORMANCE_FINAL.md`; este documento mantém o histórico do contrato do scanner.
