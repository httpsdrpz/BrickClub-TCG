# Brick Club TCG — Design System V1

Implementação React Native, Expo e TypeScript sobre a biblioteca existente em `src/shared/ui/brick`. Nenhuma dependência foi adicionada. Nenhuma implementação de banco, backend, autenticação, API ou sincronização foi alterada.

## Experimentar

Inicie o app em desenvolvimento com `npm start`. Abra **Início → Sobre o aplicativo → Abrir Design System (desenvolvimento)**. A rota `/design-system` contém paleta, seis níveis tipográficos, componentes interativos, estados e uma composição visual de splash. Em builds de produção, a rota redireciona para Sobre e o link não aparece.

A galeria não salva dados e seus exemplos não fazem chamadas de rede. Ela não substitui as cinco abas. A barra de navegação compartilhada preserva eventos de toque e toque longo do Expo Router instalado, seleção e comportamento de acesso às rotas.

## Tokens

`src/shared/ui/theme.ts` centraliza cores, fonte do sistema, tipografia, espaçamento, raios, bordas, sombras, opacidade, tempos de animação e dimensões de layout/toque.

| Uso | Valor |
| --- | --- |
| Background | `#0B0B0D` |
| Surface | `#19191C` |
| Surface Elevated | `#242428` |
| Primary Orange | `#FF6B00` |
| Primary White | `#FFFFFF` |
| Secondary Text | `#A1A1AA` |
| Border | `#333337` |
| Success | `#43D17A` |

Display 32/bold, H1 26/bold, H2 22/semibold, H3 18/semibold, Body 15/regular e Caption 12/medium. Usa fontes nativas compatíveis com Expo e mantém o wordmark como imagem independente. Os aliases anteriores de `theme` foram mantidos para compatibilidade.

## Componentes

Importe de `src/shared/ui/brick`.

| Componente | Uso e estados |
| --- | --- |
| BrickLogo | PNG original com proporção preservada; informa pendência quando ausente |
| BrickStar | Asset original de quatro pontas; sem desenho, tintura ou substituto se ausente |
| BrickButton | Primário/secundário; pressed, disabled, loading, error, success; loading bloqueia o toque e mantém o nome acessível |
| BrickCard | Surface e elevada, com borda, raio e sombra compartilhados |
| BrickInput | Label, foco, disabled, error, success e feedback acessível |
| BrickSearchBar | Busca controlada e limpeza; respeita campo desativado |
| BrickBadge | Neutro, error e success com texto explícito |
| BrickHeader | Logo original, título, ação e estrela opcional |
| BrickBottomNavigation | Abas selecionadas/desativadas, pressed, scanner central, toque longo e áreas seguras |
| BrickCardPreview | Imagem, quantidade, destaque, loading, disabled, pressed e fallback de imagem |
| BrickEmptyState | Título, descrição, ação opcional e espaço para a estrela original |
| BrickLoadingState | Skeleton e texto acessível; sem loop com movimento reduzido |
| BrickModal | Conteúdo rolável, teclado, áreas seguras, botão Fechar, voltar do Android, escape acessível e foco inicial no título |

Composição adicional: `BrickSplashScreen`. Utilitários existentes preservados: `BrickIcon`, `ScannerButton`, `LoadingSkeleton`, `EntryAnimation` e `useReducedMotion`.

## Marca: pendência explícita

**A logo original e a estrela original não foram encontradas, portanto ainda não foram utilizadas.** Não foram geradas novas imagens, imitadas letras da marca nem desenhadas estrelas convencionais. O registro `brandAssets` permanece vazio, aceitando os PNGs oficiais quando fornecidos. Instruções e nomes esperados estão em `assets/brand/README.md`.

Os espaços para estrela estão preparados no header opcional, splash visual, scanner, vazio, loading e preview destacado. Quando houver o PNG laranja, os controles do scanner o colocarão sobre fundo escuro para manter contraste sem tingir o original. Até lá, controles de câmera usam um ícone funcional de câmera.

A splash nativa com a estrela depende do asset e da configuração futura do plugin de splash; não foram inseridas referências quebradas no `app.json`. A composição da galeria não altera o tempo de inicialização.

## Acessibilidade e movimento

- Texto respeita a escala de fonte do sistema, sem bloqueio de ampliação.
- Botões e controles principais possuem área de toque de pelo menos 48 pontos.
- Campos expõem label, hint, disabled e mensagens de erro/sucesso; estados não dependem apenas da cor.
- Abas expõem papel de tab e estado selecionado; modal tem contexto modal e ações de fechamento acessíveis.
- Preferência de movimento reduzido começa conservadora, acompanha mudanças do sistema e interrompe loops. Falhas na leitura mantêm movimento desativado. Loops visuais usam `isInteraction: false` para não bloquear interações.

## Verificações

```powershell
npm run typecheck
npm run lint
npm test
npm exec -- expo export --platform android --no-bytecode --output-dir dist/design-system-v1
```

TypeScript e lint aprovados; 28 testes passaram em cinco suítes; o bundle Android foi exportado em `dist/design-system-v1`. Os testes cobrem estados inertes, busca/limpeza, mensagens, fallback de imagem, asset ausente, fonte do PNG informado, fechamento de modal, troca real de abas, entrada na galeria e movimento reduzido. O bundle não substitui verificação visual em aparelho, com fonte ampliada e leitor de tela.
