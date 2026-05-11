import { BaseSource } from "./baseSource.js";
import { fetchJson, fetchPage } from "../http/fetchPage.js";

export class AlkostoSource extends BaseSource {
  constructor() {
    super({
      id: "alkosto",
      name: "Alkosto",
      baseUrl: "https://www.alkosto.com"
    });
  }

  buildSearchUrl(query) {
    return `${this.baseUrl}/search?text=${encodeURIComponent(query.trim())}`;
  }

  async searchDetailed(query, options = {}) {
    const listingUrl = this.buildSearchUrl(query);
    const html = await fetchPage(listingUrl, options);
    const algoliaConfig = extractAlgoliaConfig(html);

    if (algoliaConfig) {
      const apiUrl = buildAlgoliaApiUrl(algoliaConfig);
      const data = await fetchJson(apiUrl, {
        ...options,
        method: "POST",
        headers: {
          "x-algolia-api-key": algoliaConfig.searchApiKey,
          "x-algolia-application-id": algoliaConfig.applicationId,
          "x-algolia-agent": "Algolia for JavaScript (5.20.0); Browser",
          "origin": this.baseUrl,
          "referer": listingUrl,
          ...options.headers
        },
        body: JSON.stringify({
          requests: [
            {
              indexName: algoliaConfig.indexName,
              params: new URLSearchParams({
                query: query.trim(),
                hitsPerPage: String(Math.max(options.maxResults ?? 10, 20)),
                page: "0"
              }).toString()
            }
          ]
        })
      });
      const rawOffers = this.extractRawSearchResults(data);
      const offers = this.normalize(rawOffers, { query, maxResults: options.maxResults });

      return {
        offers,
        diagnostic: {
          source: this.id,
          query,
          url: apiUrl,
          listingUrl,
          mode: "algolia",
          indexName: algoliaConfig.indexName,
          responseItems: data.results?.[0]?.hits?.length ?? 0,
          rawCandidates: rawOffers.length,
          normalizedOffers: offers.length,
          blocked: false
        }
      };
    }

    const rawOffers = super.extractRawSearchResults(html);
    const offers = this.normalize(rawOffers, { query, maxResults: options.maxResults });

    return {
      offers,
      diagnostic: {
        source: this.id,
        query,
        url: listingUrl,
        mode: "html",
        htmlBytes: Buffer.byteLength(html, "utf8"),
        rawCandidates: rawOffers.length,
        normalizedOffers: offers.length,
        blocked: /captcha|robot|access denied|challenge/i.test(html),
        algoliaConfigFound: false
      }
    };
  }

  extractRawSearchResults(data) {
    const hits = data.results?.[0]?.hits || data.hits || [];

    return hits.map((hit) => ({
      title: hit.name_text_es || hit.name || hit.title || hit.productName,
      price: hit.pricevalue_cop_double
        ?? hit.lowestprice_double
        ?? hit.baseprice_cop_string
        ?? hit.price?.value
        ?? hit.price
        ?? hit.salePrice
        ?? hit.priceValue,
      originalPrice: hit.priceBeforeDiscounts?.value
        ?? hit.pricebeforediscounts_cop_double
        ?? hit.oldPrice?.value
        ?? hit.originalPrice
        ?? hit.listPrice,
      discountPercent: hit.discountPercentage ?? hit.discount ?? hit.percentageDiscount,
      currency: "COP",
      url: absoluteUrl(this.baseUrl, hit.url_es_string || hit.url || hit.slug || hit.productUrl),
      imageUrl: hit["img-310wx310h_string"]
        || hit["img-750wx750h_string"]
        || hit.image
        || hit.imageUrl
        || hit.thumbnail
    }));
  }
}

export function extractAlgoliaConfig(html) {
  const algoliaBlock = sliceAlgoliaBlock(html) || html;
  const applicationId = pickFirst(algoliaBlock, [
    /applicationId["']?\s*[:=]\s*["']([A-Z0-9]+)["']/i,
    /appId["']?\s*[:=]\s*["']([A-Z0-9]+)["']/i,
    /algoliaApplicationId["']?\s*[:=]\s*["']([A-Z0-9]+)["']/i
  ]);
  const searchApiKey = pickFirst(algoliaBlock, [
    /searchApiKey["']?\s*[:=]\s*["']([a-z0-9]+)["']/i,
    /apiKey["']?\s*[:=]\s*["']([a-z0-9]+)["']/i,
    /algoliaSearchApiKey["']?\s*[:=]\s*["']([a-z0-9]+)["']/i
  ]);
  const indexName = pickFirst(algoliaBlock, [
    /indexName["']?\s*[:=]\s*["']([^"']+)["']/i,
    /algoliaIndex["']?\s*[:=]\s*["']([^"']+)["']/i,
    /data-algolia-index=["']([^"']+)["']/i
  ]);

  if (!applicationId || !searchApiKey || !indexName) {
    return null;
  }

  return { applicationId, searchApiKey, indexName };
}

function sliceAlgoliaBlock(html) {
  const start = html.search(/algolia\s*:\s*\{/i);
  if (start < 0) return null;

  return html.slice(start, start + 2000);
}

function buildAlgoliaApiUrl({ applicationId }) {
  return `https://${applicationId.toLowerCase()}-dsn.algolia.net/1/indexes/*/queries`;
}

function pickFirst(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

function absoluteUrl(baseUrl, value) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}
