# Brick Club — auditoria e arquivos aprovados

## Situação atual

Não foi encontrado um original vetorial ou raster adequado no projeto. A única referência externa disponível é `Brick Club TCG App UI Conceito.png`, um mockup composto de interface, não um arquivo mestre da marca.

Os dois arquivos abaixo são **somente recortes de referência**, foram mantidos inalterados para rastreabilidade e **não devem ser usados em produção**:

| Arquivo | Dimensões | Formato | Transparência real |
| --- | --- | --- | --- |
| `brick-reference-wordmark.png` | 161 × 39 px | RGB, 24 bits | Nenhuma; todos os pixels têm alpha 255 |
| `brick-reference-star.png` | 40 × 42 px | RGB, 24 bits | Nenhuma; todos os pixels têm alpha 255 |

Eles foram desconectados de `brand.tsx`. Não houve remoção global de preto, geração de uma nova marca, tintura, sombra ou contorno. Exportar estes recortes em 512–2048 px apenas ampliaria a falta de definição e o fundo incorporado.

## Condição antes de exportar

Receber o original em **SVG, AI, EPS ou PDF vetorial**, com elementos editáveis/contornos. Um PNG original em alta resolução com alpha verdadeiro também pode ser avaliado. Um PDF que contenha apenas o mesmo bitmap não resolve o problema.

Se o original não existir, é necessária **reconstrução vetorial e validação contra a identidade aprovada antes de qualquer exportação**. Não será utilizada uma fonte parecida nem uma geração por IA para substituir o desenho das letras ou a estrela de quatro pontas. É preciso distinguir o preto estrutural da marca do fundo do mockup no mestre, não removê-lo por limiar de cor.

## Matriz de exportação pendente

- Composições: wordmark, Brick Club TCG e símbolo isolado.
- Variantes: branca, preta e laranja, respeitando o desenho e as regras cromáticas aprovadas; a versão principal preserva a estrela laranja.
- Resoluções: 512, 1024 e 2048 px no maior lado, com a outra dimensão proporcional.
- Formato: PNG RGBA com alpha verdadeiro; áreas vazias transparentes e bordas com antialiasing.
- Preservar a margem/área de proteção e o enquadramento do mestre. Não impor um quadrado ou esticar o wordmark.
- Sem sombra, contorno ou halos artificiais. Validar sobre branco, preto e cor saturada, com inspeção de bordas a 100% e canal alpha medido.

**Nenhuma dessas variantes foi exportada a partir dos recortes inadequados.**

## Componentes preparados

`src/shared/ui/brick/brand-renditions.ts` mantém o registro `approvedBrandRenditions`, separado por composição, cor e resolução. Ele está vazio até existirem arquivos aprovados. Não contém caminhos quebrados para PNGs futuros.

`BrickLogo` aceita `lockup="wordmark" | "tcg"`, `variant="white" | "black" | "orange"` e `resolution={512 | 1024 | 2048}`. `BrickStar` usa a composição `symbol`, mantendo `orange` como padrão. Ambos continuam aceitando `source` para um arquivo original fornecido explicitamente.

O resolvedor usa a versão exata ou uma maior para redução; nunca amplia automaticamente uma versão menor nem troca a variante por outra cor. A imagem usa `resizeMode="contain"` e mantém a proporção, sem `tintColor`. Os tamanhos dos espaços existentes na interface foram preservados.

Até receber os assets, BrickLogo usa a indicação existente **“Logo original pendente”** e BrickStar não desenha um substituto. A composição visual de splash continua preparada, sem alteração de sua configuração nativa ou do restante do design.
