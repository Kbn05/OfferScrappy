import { BaseSource } from "./baseSource.js";
import { extractGenericProductCards, extractWooCommerceCards } from "../parsing/htmlFallbacks.js";
import { extractJsonLdOffers } from "../parsing/embeddedData.js";

export class WooCommerceSource extends BaseSource {
  buildSearchUrl(query) {
    const params = new URLSearchParams({
      s: query.trim(),
      post_type: "product"
    });

    return `${this.baseUrl}/?${params.toString()}`;
  }

  extractRawSearchResults(html) {
    return [
      ...extractJsonLdOffers(html),
      ...extractWooCommerceCards(html, this.baseUrl),
      ...extractGenericProductCards(html)
    ];
  }
}
