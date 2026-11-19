import type { CatalogCard } from '../official/types';

export interface PreparedCardImage {
  uri: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  temporary: true;
  cropped: false;
}
export interface ManualCardQuery { name: string; number: string; total: string }
export type CardRecognitionResult =
  | { status: 'identified'; cardId: string; method: 'manual' | 'offline_model' }
  | { status: 'uncertain'; candidates: readonly string[]; message: string }
  | { status: 'not_found'; message: string }
  | { status: 'unsupported'; message: string }
  | { status: 'error'; message: string };
export interface CardRecognitionEngine {
  recognize(imageUri: string): Promise<CardRecognitionResult>;
}
export type ScannerState =
  | { type: 'CameraLoading' }
  | { type: 'CameraPermissionDenied'; canAskAgain: boolean }
  | { type: 'CameraReady' }
  | { type: 'Capturing' }
  | { type: 'ImagePreview'; image: PreparedCardImage }
  | { type: 'ManualIdentification'; image?: PreparedCardImage; matches: readonly CatalogCard[]; selectedId?: string }
  | { type: 'IdentificationNotFound'; image?: PreparedCardImage }
  | { type: 'IdentificationResult'; image?: PreparedCardImage; card: CatalogCard }
  | { type: 'ScannerError'; message: string };
