# Modelos e identidade

O modelo de leitura PokemonCard é um alias do CatalogCard existente, não um catálogo paralelo. CardLanguage e CardRarity reutilizam os tipos atuais; são valores explícitos do registro, não inferidos pela localização do aparelho. PokemonSet, CardVariant, CardCondition, CardPriceQuote, PriceSource, CatalogVersion e SyncState estão em src/domain/models.ts.

## Regras
- IDs são strings opacas. Nome, número, idioma ou código de coleção não devem gerar IDs canônicos.
- PokemonCard mantém id, name, number (string com zeros), set (label), setId opcional, language, rarity, image e descrição. setId ausente significa relação ainda não resolvida; getBySet não converte labels em IDs.
- PokemonSet tem ID próprio e referências verificadas por provedor. CardVariant referencia cardId, idioma, finish e printingReference explícito. Acabamento desconhecido não é normal; outro acabamento exige código explícito.
- Favoritos atuais são por cardId no scope; ao dividir um agregado em variantes, a migração precisa confirmar como aplicar esse favorito, sem reinterpretá-lo silenciosamente.
- Condição pertence à entrada da coleção e à solicitação de preço. Não altera a identidade da impressão. Quantidades de condições diferentes não podem ser misturadas numa cotação exata.
- CollectionEntry usa referência composta legada estável por scope/cardId, marcada identityKind=legacy_composite. Ela NÃO é UUID Supabase. variantId e timestamps históricos ficam null quando desconhecidos; condição fica unknown.
- Uma futura migração cria UUID persistido e tabela de aliases antes de upload. Divisão de um agregado legado em variantes exige confirmação, conservação da quantidade total e plano reversível.
- Um ID como sv2-199 continua sendo interno: o exemplo Magikarp foi corrigido para 203/193 na etapa anterior mantendo o ID para preservar referências. Não parsear IDs para obter numeração/provedor.

## Dinheiro e datas
Valores monetários usam inteiros em unidade mínima da moeda, nunca floats em reais. A moeda é explícita. Pedidos/listagens e vendas concluídas têm tipos separados. Mínimo, média, máximo e quantidade de ofertas são opcionais; ausência não vira zero. observedAt pode ser null; fetchedAt registra a última obtenção bem-sucedida. Atribuição, confiança, referência e política da fonte acompanham a cotação.

## Versionamento
CatalogVersion separa versão de dados, schema e checksum. Novos dados devem ser validados em staging local antes da troca atômica; aliases preservam referências antigas. IDs PostgreSQL propostos são UUIDs canônicos novos e mapeados, não casts de strings legadas.
