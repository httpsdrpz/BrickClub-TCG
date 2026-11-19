import { pathToFileURL } from 'node:url';

export async function fetchLigaPokemonPrice(
  { card, edition, number },
  { apiKey = process.env.REEF_KEY, fetchImpl = fetch } = {},
) {
  if (![card, edition, number].every(value => typeof value === 'string' && value.trim())) {
    throw new Error('Informe o nome da carta na Liga, o código da edição e o número de colecionador.');
  }
  if (!apiKey?.trim()) throw new Error('Configure REEF_KEY no ambiente do servidor.');

  const response = await fetchImpl('https://api.reefapi.com/ligapokemon/v1/card', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey.trim() },
    body: JSON.stringify({
      card: card.trim(),
      edition: edition.trim(),
      number: number.trim(),
      offers_limit: 0,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) throw new Error(`A ReefAPI retornou HTTP ${response.status}.`);
  const result = await response.json();
  if (result?.ok !== true || !result.data || typeof result.data !== 'object' || Array.isArray(result.data)) {
    throw new Error('A ReefAPI não retornou o guia de preços da carta.');
  }
  return {
    source: 'Liga Pokémon via ReefAPI',
    currency: 'BRL',
    fetchedAt: new Date().toISOString(),
    data: result.data,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [card, edition, number] = process.argv.slice(2);
  try {
    const result = await fetchLigaPokemonPrice({ card, edition, number });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
