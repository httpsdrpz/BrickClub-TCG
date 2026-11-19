const messages = {
  INVALID_PUBLIC_CONFIG: 'A configuração do aplicativo é inválida.',
  UNEXPECTED: 'Algo deu errado. Tente novamente.',
} as const;

export class AppError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
    this.name = 'AppError';
  }
}

export function userMessage(error: unknown): string {
  return error instanceof AppError ? messages[error.code] : messages.UNEXPECTED;
}

const safeLocalMessages = new Set([
  'O cache local está inválido. Nenhum dado foi apagado.',
  'Preferências locais inválidas. Nenhum dado foi apagado.',
  'Sessão local inválida. Entre novamente. Nenhum dado da coleção foi apagado.',
  'Catálogo local indisponível.',
  'Carta não encontrada no catálogo local.',
  'Alteração de quantidade inválida.',
  'Identificador inválido.',
  'Schema local incompatível. Nenhum dado foi apagado.',
  'Versão local inválida. Nenhum dado foi apagado.',
  'Este banco exige uma versão mais recente do aplicativo.',
  'Cache do navegador inválido. Nenhum dado foi apagado.',
]);
/** Never forward raw SQL, filesystem paths, JSON snippets or server bodies to the UI. */
export function operationMessage(error: unknown): string {
  if (error instanceof AppError) return userMessage(error);
  if (error instanceof Error) {
    if (safeLocalMessages.has(error.message)) return error.message;
    if (error.name === 'QuotaExceededError') return 'Armazenamento cheio. Libere espaço e tente novamente.';
    if (error.message === 'Configure EXPO_PUBLIC_API_BASE_URL para conectar sua conta.') return 'Conexão de conta indisponível. Sua coleção local continua disponível.';
  }
  return 'Não foi possível concluir a operação. Confira os dados locais e tente novamente.';
}

