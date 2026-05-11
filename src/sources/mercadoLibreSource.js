import { BaseSource } from "./baseSource.js";
import { extractMercadoLibreCards } from "../parsing/htmlFallbacks.js";
import { extractJsonLdOffers, extractNextDataOffers } from "../parsing/embeddedData.js";

export class MercadoLibreSource extends BaseSource {
  constructor() {
    super({
      id: "mercadolibre",
      name: "MercadoLibre Colombia",
      baseUrl: "https://www.mercadolibre.com.co"
    });
  }

  buildSearchUrl(query) {
    const normalizedQuery = query.trim();
    const slug = encodeURIComponent(normalizedQuery.replace(/\s+/g, "-"));
    const hashQuery = encodeURIComponent(normalizedQuery);

    return `https://listado.mercadolibre.com.co/${slug}?sb=all_mercadolibre#D[A:${hashQuery}]`;
  }

  extractRawSearchResults(html) {
    return [
      ...extractJsonLdOffers(html),
      ...extractNextDataOffers(html),
      ...extractMercadoLibreCards(html)
    ];
  }
}
