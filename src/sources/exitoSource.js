import { BaseSource } from "./baseSource.js";
import { fetchJson } from "../http/fetchPage.js";

export class ExitoSource extends BaseSource {
  constructor() {
    super({
      id: "exito",
      name: "Exito",
      baseUrl: "https://www.exito.com"
    });
  }

  buildSearchUrl(query) {
    const params = new URLSearchParams({
      q: query.trim(),
      sort: "score_desc",
      page: "0"
    });

    return `${this.baseUrl}/s?${params.toString()}`;
  }

  buildApiSearchUrls(query, limit = 50) {
    const catalogParams = new URLSearchParams({
      ft: query.trim(),
      _from: "0",
      _to: String(Math.max(limit - 1, 0)),
      O: "OrderByScoreDESC"
    });
    const intelligentParams = new URLSearchParams({
      query: query.trim(),
      page: "0",
      count: String(limit),
      sort: "score_desc",
      locale: "es-CO"
    });

    return [
      `${this.baseUrl}/api/catalog_system/pub/products/search?${catalogParams.toString()}`,
      `${this.baseUrl}/api/io/_v/api/intelligent-search/product_search/?${intelligentParams.toString()}`
    ];
  }

  async searchDetailed(query, options = {}) {
    const limit = Math.max(options.maxResults ?? 10, 20);
    const errors = [];

    for (const url of this.buildApiSearchUrls(query, limit)) {
      try {
        const data = await fetchJson(url, options);
        const rawOffers = this.extractRawSearchResults(data);
        const offers = this.normalize(rawOffers, { query, maxResults: options.maxResults });

        return {
          offers,
          diagnostic: {
            source: this.id,
            query,
            url,
            mode: "api",
            responseItems: countApiItems(data),
            rawCandidates: rawOffers.length,
            normalizedOffers: offers.length,
            blocked: false
          }
        };
      } catch (error) {
        errors.push(`${url}: ${error.message}`);
      }
    }

    throw new Error(`No se pudo consultar Exito por API. Intentos: ${errors.join(" | ")}`);
  }

  extractRawSearchResults(data) {
    const products = Array.isArray(data) ? data : data.products || data.results || [];

    return products.map((product) => {
      const item = product.items?.[0] || product.skus?.[0] || product;
      const seller = item.sellers?.[0] || item.seller || {};
      const offer = seller.commertialOffer || seller.commercialOffer || product.commertialOffer || {};
      const price = offer.Price ?? offer.price ?? product.priceRange?.sellingPrice?.lowPrice;
      const originalPrice = offer.ListPrice ?? offer.listPrice ?? product.priceRange?.listPrice?.lowPrice;

      return {
        title: product.productName || product.name || product.title,
        price,
        originalPrice,
        currency: "COP",
        url: absoluteUrl(this.baseUrl, product.link || product.url || product.slug),
        imageUrl: item.images?.[0]?.imageUrl || item.imageUrl || product.image?.[0]?.url
      };
    });
  }
}

function countApiItems(data) {
  if (Array.isArray(data)) return data.length;
  return data.products?.length ?? data.results?.length ?? 0;
}

function absoluteUrl(baseUrl, value) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}
