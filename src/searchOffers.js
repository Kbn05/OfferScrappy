import { getSources } from "./sources/index.js";

export async function searchOffers({
  queries,
  sources,
  maxResults = 10,
  timeoutMs = 15000,
  debug = false
}) {
  const queryList = normalizeList(queries);
  const sourceList = getSources(normalizeList(sources, null));
  const results = [];
  const errors = [];
  const warnings = [];
  const diagnostics = [];

  for (const query of queryList) {
    for (const source of sourceList) {
      try {
        const { offers, diagnostic } = await source.searchDetailed(query, { maxResults, timeoutMs });
        results.push(...offers);

        if (debug) {
          diagnostics.push(diagnostic);
        }

        if (!offers.length) {
          warnings.push({
            source: source.id,
            query,
            message: diagnostic.blocked
              ? "La pagina respondio, pero parece mostrar bloqueo/captcha en vez de resultados."
              : "La pagina respondio, pero no se detectaron productos con los parsers actuales."
          });
        }
      } catch (error) {
        errors.push({
          source: source.id,
          query,
          message: error.message
        });
      }
    }
  }

  return {
    results,
    errors,
    warnings,
    ...(debug ? { diagnostics } : {})
  };
}

function normalizeList(value, fallback = []) {
  if (value === null || value === undefined) {
    return fallback;
  }

  return Array.isArray(value) ? value.filter(Boolean) : [value].filter(Boolean);
}
