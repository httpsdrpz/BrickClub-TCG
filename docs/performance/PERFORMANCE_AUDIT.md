# Performance — Prompt 09

Data: 17/11/2026. Sem redesign ou mudança de arquitetura remota. Medições em Windows x64, Node 24.21.0; **não são medidas de Android/iOS**, FPS, bateria ou inicialização do aplicativo.

## Mudanças justificadas pelo código

- `features/club/provider.tsx`: interrompe intervalo de sincronização em background e remove listener/timer no unmount.
- `shared/ui/brick/glass.tsx`: mantém identidade translúcida; tiles usam tint estático, superfícies de topo mantêm blur compatível, sem blur nativo aninhado. Background e movimento reduzido interrompem efeitos. Testes estruturais verificam um blur onde antes seriam três; isso não mede GPU.
- `brick-scanner-screen` e `ScannerFrame`: animação somente com câmera pronta/visível. Pipeline limita metadados e pixels antes do decoder e limpa cache abandonado na inicialização nativa.
- `features/search/services/local-search.ts`: tokens de ordenação pré-calculados, índices exatos por número/set e cache limitado às seis ordenações sem filtros. Resultados retornam páginas independentes. Testes comparam semântica anterior, colisões de coleção, zeros, nomes/IDs numéricos e variantes.
- `data/local/club-schema.ts` e `features/club/service.ts`: índice covering em histórico por usuário/data/id e remoção de CREATE TABLE repetido. Migração aditiva; desempate estável.

## Busca: antes/depois

`scripts/measure-hardening.cjs`: fixtures sintéticas identificadas, 100/1000/10000/50000 registros, primeira página 24; duas repetições de aquecimento e seis medidas, mesmos dados e máquina. Nenhuma fixture entra no banco do usuário. Fontes e resultados congelados em `dist/hardening-search-final-{before,after}.json` e `hardening-search-before.ts`.

Medianas em ms:

| Registros | Nome antes → depois | Número exato antes → depois | Vazia aquecida antes → depois |
| --- | --- | --- | --- |
| 100 | 0,615 → 0,279 | 0,411 → 0,016 | 0,443 → 0,003 |
| 1000 | 6,391 → 3,675 | 2,373 → 0,016 | 8,052 → 0,002 |
| 10000 | 85,271 → 47,992 | 31,573 → 0,210 | 116,344 → 0,002 |
| 50000 | 486,185 → 324,875 | 156,892 → 1,883 | 722,993 → 0,003 |

**Custos visíveis:** em 50 mil registros, construção passou de 229,560 para 367,520ms; delta de heap JS pós-GC de 13,81 para 21,33MB. Primeira consulta vazia: 716,095 → 383,309ms; primeira por nome: 483,384 → 261,605ms; primeira por número: 163,535 → 2,152ms. P95 aquecido depois: nome 348,386ms, número 1,954ms, vazia 0,004ms. Heap não inclui imagens/GPU/nativo e varia com GC.

Busca genérica grande ainda exige trabalho JS relevante; não há garantia de fluidez para catálogo de 50 mil em celular. Antes de expandir catálogo, medir em release e avaliar busca indexada local apropriada, sem impor mudanças agora. Cache rápido não elimina custo da primeira ordenação.

## SQLite

`scripts/measure-local-db.cjs`: SQLite real em memória, 20 mil históricos / 10 mil no escopo consultado; 10 aquecimentos + 60 amostras, retorno de 10 linhas. Mediana 2,0848 → 0,0046ms; P95 3,3612 → 0,0071ms. EXPLAIN: antes índice por usuário + TEMP B-TREE; depois covering index sem sort temporário. Teste de integração confirma índice, isolamento e desempate. Resultado não representa armazenamento físico de celular.

## Validação e limites

164 testes / 25 suítes, TypeScript e lint passaram. Testes cobrem lifecycle, captura concorrente, metadados, limpeza, filas/persistência, migrações, busca e falhas. Não foram medidos startup frio, frames perdidos, transições, memória nativa, bateria, tamanho de release atual ou scanner em hardware. Não há ADB/SDK Android, Java ou Xcode disponíveis neste host. Timeout inicial do serviço opcional de conta continua sendo risco de latência; uso guest local não depende dele.

Outros arquivos de validação alterados/criados: `tests/unit/{image-header,local-search,security-errors}.test.ts`, testes de preparação de imagem e integridade SQLite, `tests/integration/{glass-hardening,offline-config,club-startup,web-storage,card-search-hook}`. Testes usam adaptadores falsos apenas nas bordas; busca e SQLite exercitam lógica real.
