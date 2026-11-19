# Segurança

## Scanner Engine V1

O scanner solicita câmera sob ação do usuário e permite selecionar uma imagem pelo picker do sistema. Não envia fotografias nem pede acesso amplo ao armazenamento Android. Fotos ficam no cache, com limpeza limitada aos arquivos registrados pelo fluxo, ao descartar/sair/background e limpeza de abandonados com mais de 24 horas na inicialização. Resultados e detalhes abertos pelo scanner evitam imagens remotas. Consulte `SCANNER_ENGINE.md` para os limites da limpeza, captura e validação em aparelho. Microfone continua desativado.

## Configuração e dados

- Trate o bundle e toda variável `EXPO_PUBLIC_*` como públicos. Guarde chaves privadas, credenciais e segredos no backend ou no serviço de build, sem expô-los no bundle.
- Use a configuração validada para URLs de rede. Valide também dados externos antes de persistir ou exibir e use parâmetros vinculados nas consultas SQLite.
- Separe persistência em `src/data/local` de acesso remoto em `src/data/network`.
- Mostre ao usuário as mensagens do catálogo de erros. Preserve imagens, tokens, credenciais e dados pessoais fora dos logs e relatos de falha.

## Permissões e dependências

- A câmera é solicitada apenas no scanner. Microfone, armazenamento externo, sobreposição e vibração continuam bloqueados no Android. O plugin de câmera inclui a justificativa de acesso no iOS; fotos ficam no cache local.
- Revise o manifesto Android mesclado e o Info.plist do iOS para cada build de distribuição. O manifesto de desenvolvimento pode incluir permissões para ferramentas do Expo.
- Mantenha `package-lock.json` sob controle de versão e instale com `npm ci`. A configuração npm desativa scripts de ciclo de vida. Inspecione scripts necessários antes de executá-los.
- Execute `npm audit` e `npm exec -- expo install --check` ao alterar dependências. Revise alertas diretos e transitivos antes de distribuir builds.

Comunique vulnerabilidades em particular ao responsável pelo projeto. Inclua a versão, o impacto e passos de reprodução com dados fictícios.

## API do MVP

- Senhas derivadas com scrypt e salt individual; tokens aleatórios de 256 bits com somente o hash persistido no servidor e validade de 24 horas. O app guarda a sessão em SecureStore.
- Consultas parametrizadas, limites de corpo (16 KiB), validação de e-mail/senha/deltas, rate limit por endereço nas rotas de autenticação e mensagens sem detalhes internos.
- Coleção e idempotência têm chave composta com o usuário autenticado. Nenhuma rota aceita trocar o proprietário.
- O servidor escuta apenas em loopback por padrão. HTTPS deve ser terminado por proxy antes de qualquer uso remoto. Não confie em `X-Forwarded-For` enviado livremente pelo cliente; o limitador atual usa o endereço da conexão. Atrás de proxy, ele limita o conjunto de clientes e deve ser adaptado antes de produção.
- O SQLite do aparelho não é criptografado e retém cache/pendências após logout. A separação por conta ocorre na aplicação, não protege contra acesso físico ao dispositivo desbloqueado.
- Esta é uma implementação local de MVP. Antes de produção: tratar os alertas de dependências, testar em dispositivo, backups/restauração, limitação de tráfego global no proxy, observabilidade, recuperação de conta, revogação de todas as sessões e migração de banco com versionamento. Não há serviço de recuperação de senha nesta entrega.
