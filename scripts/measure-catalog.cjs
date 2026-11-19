// Synthetic benchmark only: no imports, network, artwork or user databases.
const fs = require('node:fs');
const os = require('node:os');
const ts = require('typescript');
const { performance } = require('node:perf_hooks');
const exportsObject = {};
new Function('exports', 'require', ts.transpileModule(fs.readFileSync('src/features/search/services/local-search.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(exportsObject, require);
async function main() {
  const results = [];
  for (const count of [1000, 10000, 50000]) {
    const cards = Array.from({ length: count }, (_, i) => {
      const base = Math.floor(i / 4), id = `brick:variant:synthetic-${i}`;
      return { id, variantId: id, canonicalCardId: `brick:card:synthetic-${base}`, printing: i % 2 ? 'holo' : 'normal',
        name: base % 2 ? 'Synthetic Alpha' : 'Synthetic Beta', number: String(base % 200 + 1).padStart(3, '0') + '/198',
        setId: `brick:set:synthetic-${Math.floor(base / 200)}`, set: `Synthetic Set ${Math.floor(base / 200)}`,
        language: i % 4 < 2 ? 'EN' : 'PT', rarity: 'Synthetic', image: '', description: 'SYNTHETIC BENCHMARK ONLY' };
    });
    global.gc?.();
    const initialHeap = process.memoryUsage().heapUsed;
    const started = performance.now();
    const repository = new exportsObject.LocalCardCatalogRepository(cards);
    const constructionMs = performance.now() - started;
    global.gc?.(); const indexHeapDeltaBytes = process.memoryUsage().heapUsed - initialHeap;
    const queries = [];
    for (const text of ['025/198', 'synthetic alpha']) {
      const samples = []; let firstQueryMs = 0, total = 0;
      for (let run = 0; run < 14; run++) {
        const before = performance.now(); const result = await repository.search({ text, limit: 24 }); const elapsed = performance.now() - before;
        if (run === 0) firstQueryMs = elapsed;
        if (run >= 3) samples.push(elapsed);
        total = result.total;
        if (result.cards.length > 24 || result.cards.some(c => !c.description.startsWith('SYNTHETIC'))) throw Error('Invalid benchmark result');
      }
      const sorted = [...samples].sort((a,b) => a-b);
      queries.push({ text, total, firstQueryMs, samplesMs: samples, medianMs: sorted[5], p95Ms: sorted[10] });
    }
    global.gc?.();
    results.push({ count, constructionMs, indexHeapDeltaBytes, heapAfterQueriesBytes: process.memoryUsage().heapUsed, rssBytes: process.memoryUsage().rss, queries });
  }
  console.log(JSON.stringify({ environment: { node: process.version, platform: os.platform(), release: os.release(), arch: os.arch(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, systemMemoryBytes: os.totalmem() },
    methodology: 'Desktop Node; 3 warmups + 11 measured searches, first page 24; P95 nearest rank of 11 (small sample); post-GC heap delta excludes fixture allocation and native/GPU memory. No mobile measurement, no real card records.', results }, null, 2));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
