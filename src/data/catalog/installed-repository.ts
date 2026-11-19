import type { CardCatalogRepository, CardSearchQuery } from '../../features/search/types';
import { LocalCardCatalogRepository } from '../../features/search/services/local-search';
import type { SqliteCatalogStore } from './sqlite-catalog';

/** Uses the current search engine. No remote adapter, implicit demo fallback or image download. */
export class InstalledCardCatalogRepository implements CardCatalogRepository {
  private cached?: { versionId: string | null; repository: LocalCardCatalogRepository };
  private loading?: Promise<LocalCardCatalogRepository>;
  constructor(private readonly store: SqliteCatalogStore) {}
  private async repository(): Promise<LocalCardCatalogRepository> {
    if (this.loading) return this.loading;
    const task = (async () => {
      const current = await this.store.activeVersion();
      if (this.cached && this.cached.versionId === (current?.id ?? null)) return this.cached.repository;
      const snapshot = await this.store.readActive();
      const repository = new LocalCardCatalogRepository(snapshot.cards);
      this.cached = { versionId: snapshot.version?.id ?? null, repository };
      return repository;
    })();
    this.loading = task;
    try { return await task; } finally { this.loading = undefined; }
  }
  getById(id: string) { return this.store.getById(id); }
  async getBySet(setId: string) { return (await this.repository()).getBySet(setId); }
  async search(query: CardSearchQuery, signal?: AbortSignal) { return (await this.repository()).search(query, signal); }
}
