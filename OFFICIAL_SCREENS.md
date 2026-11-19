# Brick Club TCG — Prompt 03

> Atualização do Prompt 04: o placeholder do scanner foi substituído por câmera real e identificação assistida offline. Consulte `SCANNER_ENGINE.md`. As demais telas e o acervo em memória continuam preservados; o texto abaixo registra o escopo original do Prompt 03.

## Abrir a experiência oficial

```powershell
npm start
```

O modo padrão é demonstrativo, sem conta, API, banco ou servidor. Não execute `npm run api` ou `npm run dev` para esta fase; esses comandos pertencem à integração anterior. Se a variável `EXPO_PUBLIC_EXPERIENCE` estiver definida como `connected` no seu ambiente, remova-a e reinicie o Expo para voltar à demonstração.

## Telas e rotas

| Tela | Rota | Funcionalidades |
| --- | --- | --- |
| Home | `/` | Header com BrickLogo, saudação, busca, card do scanner, resumo do acervo, exploração e recentes |
| Busca | `/search` | Nome, coleção, número completo como 199/193, filtros combinados de coleção/raridade/idioma, vazio e skeleton |
| Scanner | `/scanner` | Placeholder de câmera, moldura, espaço para estrela original, captura demonstrativa, processamento visual, não identificada e busca manual |
| Coleção | `/collection` | Total de cópias, cartas únicas, busca e filtros, grid/lista, adicionar e acesso aos favoritos |
| Ajustes | `/settings` | Preferências visuais, idioma, notificações apenas de interface, Sobre, versão, privacidade pendente e reserva para sincronização |
| Detalhes | `/card/[id]` | Imagem com fallback, metadados, adição/remoção, favorito, informações e “Cotação indisponível” |
| Favoritos | `/favorites` | Grid de favoritas, detalhes e vazio personalizado |

As cinco abas seguem a ordem **Início · Busca · Scanner · Coleção · Ajustes**. O Scanner mantém destaque central. Favoritos abre pela Coleção e Detalhes permanece uma rota própria com retorno nativo. Links antigos de Perfil continuam previstos pelo alias `/profile` para Ajustes. Sobre e a galeria de desenvolvimento foram preservados.

## Arquitetura

- `src/features/official/types.ts`: contratos tipados de catálogo, filtros, coleção, preferências e repositório.
- `src/features/official/mocks/catalog.ts`: catálogo central demonstrativo; não contém preços.
- `src/features/official/services/demo-repository.ts`: implementação em memória com interface desacoplada e funções puras de filtragem.
- `src/features/official/hooks/demo-provider.tsx`: estado compartilhado e tratamento de loading/erro; repositório injetável para testes.
- `src/features/official/components/catalog.tsx`: página, títulos, grid/lista responsivos, filtros, favoritos, resumo, cotação futura e feedback.
- `src/features/official/screens`: sete telas independentes.
- `src/features/official/experience.ts`: escolha explícita entre demonstração e experiência conectada anterior.
- `src/shared/ui`: Design System oficial reutilizado, incluindo animações que respeitam movimento reduzido.

O repositório em memória guarda quantidades, favoritos, últimas cartas consultadas e preferências durante a sessão do aplicativo. Reiniciar/recarregar a aplicação limpa esses dados. Ele não escreve em SQLite, SecureStore, arquivos ou serviços remotos. Coleção inicia vazia para não simular um acervo pessoal real.

A busca normaliza acentos e diferenças de maiúsculas. Uma numeração completa compara numerador **e denominador**: `199/193` não corresponde a `199/102`. Os três filtros são combinados com a busca. O histórico recente não repete cartas e conserva as seis consultas mais recentes.

## Código anterior preservado

Os arquivos de dados, backend, autenticação, provider conectado e telas anteriores em `src/features/club` não foram reimplementados. Para recuperar a experiência anterior, use a variável pública `EXPO_PUBLIC_EXPERIENCE=connected` e a configuração já documentada de API. Esse modo é opcional e não faz parte da demonstração do Prompt 03. No padrão, o provider conectado nem é montado e a configuração de URL da API não é exigida.

## Limites honestos da prévia

- A logo e a estrela originais continuam ausentes. `BrickLogo`, `BrickStar` e `brandAssets` foram preservados. Não foi gerada ou redesenhada nenhuma marca. Consulte `assets/brand/README.md` para inserir os PNGs aprovados.
- O scanner não abre a câmera nem analisa imagens nesta fase. A captura demonstra processamento por 700 ms e termina em “Carta não identificada”, com identificação manual disponível. O scanner físico anterior continua no código do modo conectado.
- As imagens das cartas são referências remotas opcionais em inglês, com fallback no grid e nos detalhes. O catálogo e os filtros não dependem de chamadas de API; metadados e idiomas são demonstrativos, e a arte pode não coincidir com o idioma.
- Todos os preços continuam indisponíveis. Nenhum valor monetário foi inventado.
- O idioma disponível é Português (Brasil); a opção English é exibida desativada como futura.
- Notificações são preferências de interface; não há solicitação de permissão, assinatura de push ou envio.
- A política de privacidade abre um aviso local de documento em preparação. Não existe URL inventada.
- Sincronização futura não tem ações que finjam salvar em servidor.

## Android, iOS e acessibilidade

Layout considera áreas seguras, teclado, largura disponível e ampliação de fontes. O grid passa a uma coluna com texto ampliado; a preferência de cards compactos usa três colunas somente quando há largura. Botões, abas, radios e switches possuem papéis/rótulos/estados acessíveis. Favoritar tem feedback sutil apenas quando movimento é permitido. As transições de detalhes e favoritos respeitam movimento reduzido.

## Validação

```powershell
npm run typecheck
npm run lint
npm test -- --testTimeout=15000
npm exec -- expo export --platform all --no-bytecode --output-dir dist/official-screens
```

TypeScript e lint aprovados. A suíte completa passou com 35 testes em sete grupos, usando o limite de 15 segundos por teste para os fluxos de navegação. O Expo foi iniciado offline com Metro e QR Code e encerrado após a verificação. A exportação valida bundles JavaScript de Android e iOS; não produz APK/IPA e não substitui testes visuais em aparelho. A marca original e a conferência física em Android/iOS permanecem pendentes. Não foi iniciada a fase do Prompt 04.
