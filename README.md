# BrickClub TCG

## Scanner real — Prompt 04

O scanner oficial agora usa `expo-camera`, revisão de foto local e identificação manual com o catálogo demonstrativo, sem servidor ou IA. Execute `npm start` e abra Scanner. Veja `SCANNER_ENGINE.md` para fluxo, testes, privacidade, alterações de permissões e verificação em aparelho. A coleção continua em memória nesta experiência; a foto não é salva no acervo. Builds próprios precisam ser reconstruídos para receber a correção de permissão nativa.

## Telas oficiais — Prompt 03

A experiência padrão agora é um frontend demonstrativo completo, sem login e sem servidor. Execute `npm start`. Home, Busca, Scanner, Coleção e Ajustes ficam nas cinco abas; Favoritos e Detalhes têm rotas próprias. Quantidades, favoritos e preferências ficam apenas em memória. Consulte `OFFICIAL_SCREENS.md` para escopo, testes, pendências de marca e preservação do modo conectado anterior.

O código da experiência conectada anterior, com conta, API, coleção persistida e scanner físico, continua preservado. As instruções a seguir documentam esse modo opcional. A experiência padrão do Prompt 03 usa somente mocks locais em memória.

## Executar o MVP integrado anterior (opcional)

Use Node.js 24. A API local usa `node:sqlite`, sessões opacas e scrypt; não requer serviços externos. A stack NestJS/PostgreSQL/Prisma sugerida na conversa ainda não foi implementada: esta entrega usa Node HTTP + SQLite persistente, adequada à validação local em um único processo.

Na pasta deste projeto, abra dois terminais:

```powershell
# Terminal 1 — API no computador local
npm run api

# Terminal 2 — app no emulador Android
$env:EXPO_PUBLIC_EXPERIENCE = 'connected'
$env:EXPO_PUBLIC_DEV_API_BASE_URL = 'http://10.0.2.2:3000'
npm run android
```

Para um celular na mesma rede, inicie a API com `$env:HOST = '0.0.0.0'` antes de `npm run api` e use o IP privado do computador no lugar de `10.0.2.2`. Permita a porta 3000 apenas na rede privada. HTTP é aceito somente em desenvolvimento, em endereços privados; use contas de teste. Não publique essa porta na internet. Em builds de distribuição, use `EXPO_PUBLIC_API_BASE_URL=https://seu-dominio` com um proxy HTTPS na frente da API. Não há backend hospedado nesta entrega.

Crie uma conta com senha de 12 a 128 caracteres. Abra Catálogo, busque Pikachu ou 58, confira os detalhes e adicione uma carta. Resumo e Coleção refletem a quantidade real. Sem conexão, as mudanças ficam em SQLite; o app tenta sincronizar ao voltar ao primeiro plano, a cada 30 segundos e pelo botão Sincronizar. Retentativas usam o mesmo identificador para não duplicar alterações. Mudanças de vários aparelhos são deltas somados, com quantidade limitada a 0–999.

A sessão fica no armazenamento protegido do sistema e expira no servidor após 24 horas. O cache e a fila local são separados por usuário. Ao expirar, saia e entre novamente com a mesma conta para enviar pendências. O logout offline apaga a sessão do aparelho, mas a sessão remota só poderá ser invalidada online ou expirar. O cache local não é criptografado e permanece no aparelho após sair.

O catálogo inicial contém **seis cartas reais do Base Set**, com imagens remotas: não é um catálogo Pokémon completo. Não há preços, IA, reconhecimento automático ou certificação. O scanner pede permissão de câmera, captura uma foto temporária e permite procurar/confirmar a carta manualmente. Fotos não são enviadas à API. Valide câmera e retomada offline num aparelho real antes de distribuir.

```powershell
npm run test:api
npm run typecheck
npm run lint
npm test
```

A API salva os dados em `backend/brickclub.sqlite` (ignorado no controle de versão). Configure `DATABASE_PATH`, `PORT` e `HOST` se necessário. Faça backup do banco antes de qualquer mudança de esquema. Não execute múltiplas instâncias compartilhando este banco. Endpoints: `GET /health`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /cards?q=`, `GET /collection`, `POST /collection/operations`. Todas as rotas de dados exigem `Authorization: Bearer <token>` e obtêm o usuário da sessão, nunca do corpo enviado.

## Ambiente local

Use Node.js 22.13 ou superior e npm. Para abrir no Android, prepare um emulador ou conecte um dispositivo com o Expo Go compatível com o SDK 58. No Windows, o iOS pode ser aberto em um iPhone com Expo Go. O simulador iOS requer macOS.

```powershell
npm ci
npm run android
```

A URL do backend é opcional. Para configurá-la, copie `.env.example` para `.env.local` e informe uma URL HTTPS pública sem credenciais, parâmetros de consulta ou fragmentos. Variáveis `EXPO_PUBLIC_*` ficam no bundle.

## Verificações

```powershell
npm run typecheck
npm run lint
npm test
npm exec -- expo install --check
npm audit
npm exec -- expo export --platform android --no-bytecode --output-dir dist/android
```

A exportação com --no-bytecode verifica o bundle JavaScript. Para validar Hermes, repita a exportação sem essa opção. Para validar a abertura, use um aparelho ou emulador.

No Android, abra Início, toque em **Sobre o aplicativo** e volte pelo cabeçalho ou pelo botão do sistema. Para builds distribuíveis, associe o aplicativo a um projeto EAS e use o perfil `preview` para distribuição interna ou `production` para as lojas.

## Organização

- `src/app` contém as rotas e o limite de erros da navegação.
- `src/features` contém as telas agrupadas por funcionalidade.
- `src/shared` contém o tratamento de erros, os tokens visuais e os componentes reutilizáveis.
- `src/data/local` abre o banco SQLite. As migrações virão com o primeiro esquema.
- `src/data/network` valida a configuração pública de rede.
- `tests/unit` e `tests/integration` cobrem a configuração e a navegação em ambiente simulado.

## Testar o app e a API juntos

No diretório do projeto, execute `npm run dev`. O comando inicia a API na rede local e o Expo, e passa a URL da API ao aplicativo automaticamente. No Windows, usa a interface da rota padrão para evitar selecionar adaptadores virtuais. O computador e o celular devem estar na mesma rede. Abra o endereço/QR code do Expo e crie uma conta na aba Perfil. Depois busque Pikachu no Mercado, adicione à coleção, feche e abra o app para conferir a persistência. O catálogo atual tem seis cartas reais; não inclui reconhecimento automático nem preços.

Se houver VPN ou mais de uma rede, defina `BRICK_DEV_HOST` com o IP privado desejado antes de executar o comando. `PORT` controla a porta da API. O comando publica somente o servidor de desenvolvimento na rede local; os comandos existentes continuam disponíveis. Use Ctrl+C para encerrar a API e o Expo.

`npm run dev -- --check` verifica a escolha do endereço sem abrir servidores. `npm run test:dev` executa os testes da configuração de desenvolvimento.
