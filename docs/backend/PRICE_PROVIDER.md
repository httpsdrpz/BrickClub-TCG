# Preços: contrato independente de provedor

CardPriceProvider.getPrice recebe CardPriceRequest e devolve CardPriceQuote ou null. Falha de integração é erro explícito, não cotação zero nem ausência simulada. UnavailablePriceProvider é um stub desativado; não há endpoint, scraper, SDK remoto ou chamada a Liga Pokémon.

Request identifica card canônico, variante quando conhecida, mapping do provedor, set, número textual, nome, idioma, finish e condição. O matcher puro reutiliza a normalização de nomes/idiomas/números existente, preservando os dados originais. Um mapping externo precisa estar verificado e vinculado ao card e à variante solicitados. Todos os campos conhecidos precisam concordar. ID externo conflitante, múltiplos candidatos ou campos críticos ausentes resultam em ambiguous/not_found, nunca em preço confiável de outra impressão.

A prioridade é o ID externo verificado, depois set/número/nome/idioma/impressão/condição. Só há matched quando a variante exata e o mapping verificado estão presentes. EN, JA, holo, reverse e condições diferentes não são intercambiáveis. Não é um reconhecimento de imagem ou prova de autenticidade.

Quote separa asking de completed_sales. Valores suportados são opcionais, inteiros na unidade mínima da moeda. Data de observação desconhecida é null. Atribuição, fonte, referência externa e confiança acompanham os valores. Nenhum preço de fixture entra na UI; BrickPricePanel continua exibindo indisponibilidade.

## Cache preparado, não conectado
MemoryPriceQuoteCache é uma implementação isolada para contratos e testes, não um novo armazenamento da coleção ou cache persistente ativo. Chaves incluem card/variante/condição/moeda/fonte/tipo. Fonte precisa autorizar cache offline e exibição; TTL e retenção devem ser conhecidos. fresh/stale/expired/unknown são derivados da política vigente e da observação (ou obtenção quando não há observação). Revogação bloqueia leitura. Respostas antigas, valores inválidos e falhas de provedor não sobrescrevem o último registro válido. Para versão persistente futura, adicionar transação/staging e invalidação por versão/licença; não usar a tabela de coleção.

## Gate obrigatório Liga Pokémon ou outro provedor
Verificar documentalmente: existência e modalidade de acesso autorizado, termos vigentes, reutilização comercial, direito de cache/offline e redistribuição, atribuição, frequência permitida, limites, custos e correspondência exata de variantes/condição. Não presumir API oficial nem atualização precisa de 24 horas. Sem autorização e mapeamento confiável, integração permanece desativada. Chaves de fornecedor ficam no servidor.

## Funções candidatas, sem deploy
- catalog-sync: job servidor confiável, licença, checksum, staging, limites de tamanho, versão compatível e publicação atômica.
- price-lookup: validar request/variante, autenticação conforme licença, autorização de leitura, cache/freshness e resposta estruturada.
- price-refresh: worker privilegiado, credenciais servidor, allowlist de hosts, timeout por provedor, backoff com jitter, Retry-After e circuit breaker. Sem retry infinito, sem evadir proteção anti-bot.
- collection-sync: JWT verificado, owner do token, limites por usuário/dispositivo, schema version, transação idempotente e resposta com revisão/cursor.

Rate limiting, quotas, tamanho máximo, timeout, códigos structured (INVALID_INPUT, UNAUTHORIZED, FORBIDDEN, AMBIGUOUS_VARIANT, PROVIDER_UNAVAILABLE, RATE_LIMITED, SCHEMA_INCOMPATIBLE) e logs com requestId/contadores sem token, imagem, e-mail, corpo privado ou segredo precisam ser testados antes de ativação.

printingReference também é obrigatório para promover o match a confiável; finish sozinho não distingue primeira edição de impressão ilimitada. Policies de cache precisam corresponder ao ID da fonte da cotação, impedindo usar a permissão de uma fonte para dados de outra.

verifiedAt é um campo de proveniência, não uma assinatura ou prova de autorização do cliente. No futuro, o servidor deverá consultar mappings confiáveis e políticas vigentes; nunca aceitar um mapping autodeclarado pelo aplicativo como permissão de ingestão ou evidência suficiente de correspondência.
