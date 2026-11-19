# Frontend Brick Club

> O Prompt 03 introduziu as telas oficiais em modo demonstrativo, que agora é o padrão. Consulte `OFFICIAL_SCREENS.md`. A descrição abaixo documenta a experiência conectada anterior, preservada e disponível pela opção `EXPO_PUBLIC_EXPERIENCE=connected`.

Implementado sobre a arquitetura existente, preservando Expo Router, API autenticada, SecureStore, SQLite e fila de sincronização. Nenhuma nova dependência é necessária.

## Navegação

- Início: saudação, números reais do acervo, atalhos e últimas inclusões locais.
- Busca: nome, número e expansão no catálogo sincronizado; funciona offline após o primeiro carregamento.
- Scanner: aba central, permissão de câmera, enquadramento, captura real, revisão e fallback manual. A câmera desmonta ao sair da tela. Não simula reconhecimento automático.
- Carta: imagem, expansão, número, raridade, quantidade, adição e remoção persistidas.
- Coleção: grid, busca local, filtro por expansão e repetidas. Abra uma carta para alterar quantidades.
- Perfil: cadastro/login, conta conectada, sincronização manual, pendências, nome e densidade visual persistidos por usuário.

O scanner central fica disponível nas cinco abas. O detalhe da carta tem também um atalho direto ao scanner. Estados de carregamento, vazio e falha estão integrados. Botões possuem rótulos acessíveis, áreas de toque e feedback de operação; a navegação do detalhe usa transição discreta de fade.

## Dados reais e limites

O backend existente contém seis cartas reais do Base Set. Não foi substituído por outro catálogo nem expandido artificialmente. Não há preços. O scanner é assistido: o usuário fotografa e confirma nome/número pela busca. Fotos não são enviadas à API.

Persistência e sincronização reutilizam `src/features/club/service.ts`. O novo provider compartilha sessão, cache, coleção e fila entre as rotas. As operações da interface e sincronizações são serializadas pelo mesmo bloqueio para evitar alterações concorrentes. Preferências ficam em `club_preferences`, separadas por usuário. A API não recebe preferências locais.

Sem conexão, a sessão salva permite carregar o cache e editar a coleção. O primeiro login e primeiro carregamento de catálogo precisam de conexão. Imagens remotas têm fallback quando indisponíveis. A sessão expira em 24 horas; para enviar pendências após expirar, entre novamente com a mesma conta.

## Executar e validar

Siga o README para iniciar a API e definir a URL de desenvolvimento. Em seguida:

```sh
npm start
npm run typecheck
npm test
npm run test:api
npm exec -- expo export --platform android --no-bytecode --output-dir dist/frontend-android
```

Câmera, áreas seguras e retomada offline devem ser conferidas num aparelho ou emulador antes da distribuição.
