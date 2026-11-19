import type { CatalogCard } from '../../official/types';
import { searchLocalCards } from '../../search/services/local-search';
import type { CardRecognitionEngine, CardRecognitionResult, ManualCardQuery } from '../types';

export function validateManualQuery(query: ManualCardQuery): string | undefined {
  if (query.name.length > 80 || Array.from(query.name).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return 'Use um nome com até 80 caracteres, sem caracteres de controle.';
  if ([query.number, query.total].some(value => value.trim() && !/^\d{1,4}$/.test(value.trim()))) return 'Número e total da coleção devem ter de 1 a 4 dígitos.';
  if ([query.number, query.total].some(value => value.trim() && /^0+$/.test(value.trim()))) return 'Número e total precisam ser maiores que zero.';
  if (!query.name.trim() && !query.number.trim() && !query.total.trim()) return 'Informe um nome ou número para buscar.';
  // Secret rares may have a numerator greater than the printed set total.
  return undefined;
}

export class ManualRecognitionEngine implements CardRecognitionEngine {
  async recognize(imageUri: string): Promise<CardRecognitionResult> {
    if (!imageUri.startsWith('file://')) return { status: 'error', message: 'Use uma fotografia local válida.' };
    return { status: 'unsupported', message: 'A identificação automática não está disponível. Confira os dados da carta manualmente.' };
  }

  search(query: ManualCardQuery, catalog: readonly CatalogCard[]): readonly CatalogCard[] {
    const error = validateManualQuery(query);
    if (error) throw new Error(error);
    return searchLocalCards(catalog, { text: query.name, number: query.number, total: query.total });
  }

  confirm(cardId: string, matches: readonly CatalogCard[]): CardRecognitionResult {
    return matches.some(card => card.id === cardId)
      ? { status: 'identified', cardId, method: 'manual' }
      : { status: 'not_found', message: 'Selecione uma correspondência do catálogo disponível.' };
  }
}
