import type { CardVariant, CatalogVersion, PokemonCard, PokemonSet } from '../../domain/models';

export interface CatalogPackage {
  kind: 'production';
  revision: number;
  version: CatalogVersion;
  sets: PokemonSet[];
  records: { card: PokemonCard; variant: CardVariant }[];
}
/** Trusted local review, never read from the imported JSON itself. */
export interface CatalogSourceGrant {
  sourceId: string;
  reference: string;
  evidence: string;
  reviewedBy: string;
  reviewedAt: string;
  metadataRedistribution: boolean;
  offlineStorage: boolean;
  historicalRetention: boolean;
  commercialUse: boolean;
}
export interface CatalogImportApproval {
  sourceId: string;
  grantReference: string;
  artifactSha256: string;
  usage: 'internal_prototype' | 'commercial';
}
/** No real provider has been reviewed/authorized for this release. */
export const approvedCatalogSources: readonly CatalogSourceGrant[] = Object.freeze([]);
export class CatalogImportError extends Error {
  constructor(message: string) { super(message); this.name = 'CatalogImportError'; }
}
