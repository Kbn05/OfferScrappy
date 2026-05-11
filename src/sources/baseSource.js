import { normalizeOffer } from "../domain/offer.js";
import { fetchPage } from "../http/fetchPage.js";
import { extractGenericProductCards } from "../parsing/htmlFallbacks.js";
import { extractJsonLdOffers, extractNextDataOffers } from "../parsing/embeddedData.js";

export class BaseSource {
  constructor({ id, name, baseUrl }) {
    this.id = id;
    this.name = name;
    this.baseUrl = baseUrl;
  }

  buildSearchUrl() {
    throw new Error("buildSearchUrl must be implemented by source adapters");
  }

  async search(query, options = {}) {
    const details = await this.searchDetailed(query, options);
    return details.offers;
  }

  async searchDetailed(query, options = {}) {
    const url = this.buildSearchUrl(query);
    const html = await fetchPage(url, options);
    const rawOffers = this.extractRawSearchResults(html);
    const offers = this.normalize(rawOffers, { query, maxResults: options.maxResults });

    return {
      offers,
      diagnostic: {
        source: this.id,
        query,
        url,
        htmlBytes: Buffer.byteLength(html, "utf8"),
        rawCandidates: rawOffers.length,
        normalizedOffers: offers.length,
        blocked: looksBlocked(html)
      }
    };
  }

  parseSearchResults(html, context = {}) {
    return this.normalize(this.extractRawSearchResults(html), context);
  }

  extractRawSearchResults(html) {
    const rawOffers = [
      ...extractJsonLdOffers(html),
      ...extractNextDataOffers(html),
      ...extractGenericProductCards(html)
    ];

    return rawOffers;
  }

  normalize(rawOffers, context = {}) {
    return rawOffers
      .map((offer) => normalizeOffer({
        ...offer,
        source: this.id,
        query: context.query
      }))
      .filter(Boolean)
      .slice(0, context.maxResults ?? 10);
  }
}

function looksBlocked(html) {
  return /captcha|access denied|unusual traffic|verifica que eres|blocked|challenge-platform|__CF\$cv/i.test(html);
}
