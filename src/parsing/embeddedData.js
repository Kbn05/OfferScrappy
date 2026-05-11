import { cleanText, parseMoney } from "../domain/offer.js";

export function extractJsonLdOffers(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const results = [];

  for (const [, rawJson] of scripts) {
    for (const item of parsePossiblyManyJsonObjects(rawJson)) {
      results.push(...offersFromStructuredData(item));
    }
  }

  return results;
}

export function extractNextDataOffers(html) {
  const match = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match) {
    return [];
  }

  const data = safeJsonParse(match[1]);
  if (!data) {
    return [];
  }

  return findOfferLikeObjects(data);
}

export function findOfferLikeObjects(value) {
  const found = [];
  const seen = new WeakSet();

  function visit(node) {
    if (!node || typeof node !== "object") {
      return;
    }

    if (seen.has(node)) {
      return;
    }
    seen.add(node);

    const candidate = offerFromLooseObject(node);
    if (candidate) {
      found.push(candidate);
    }

    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }

    for (const child of Object.values(node)) {
      visit(child);
    }
  }

  visit(value);
  return dedupeLooseOffers(found);
}

function offersFromStructuredData(data) {
  const nodes = flattenStructuredData(data);
  const results = [];

  for (const node of nodes) {
    if (node["@type"] === "ItemList" && Array.isArray(node.itemListElement)) {
      for (const listItem of node.itemListElement) {
        const item = listItem.item || listItem;
        const offer = offerFromStructuredObject(item);
        if (offer) results.push(offer);
      }
      continue;
    }

    const offer = offerFromStructuredObject(node);
    if (offer) results.push(offer);
  }

  return dedupeLooseOffers(results);
}

function flattenStructuredData(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data.flatMap(flattenStructuredData);

  const graph = data["@graph"];
  if (Array.isArray(graph)) {
    return [data, ...graph.flatMap(flattenStructuredData)];
  }

  return [data];
}

function offerFromStructuredObject(item) {
  if (!item || typeof item !== "object") return null;

  const offers = Array.isArray(item.offers) ? item.offers[0] : item.offers;
  const title = item.name || item.title;
  const price = offers?.price || offers?.lowPrice || item.price;

  if (!title || !price) {
    return null;
  }

  return {
    title,
    price,
    originalPrice: offers?.highPrice || item.originalPrice,
    currency: offers?.priceCurrency || item.priceCurrency,
    url: item.url || offers?.url,
    imageUrl: Array.isArray(item.image) ? item.image[0] : item.image
  };
}

function offerFromLooseObject(item) {
  const title = firstString(item, ["name", "title", "productName", "displayName", "itemTitle"]);
  const price = firstMoney(item, [
    "price",
    "sellingPrice",
    "salePrice",
    "priceValue",
    "currentPrice",
    "lowPrice",
    "amount",
    "value"
  ]);

  if (!title || !price) {
    return null;
  }

  return {
    title,
    price,
    originalPrice: firstMoney(item, [
      "originalPrice",
      "listPrice",
      "oldPrice",
      "fullPrice",
      "highPrice",
      "previousPrice",
      "regularPrice"
    ]),
    discountPercent: firstString(item, ["discount", "discountPercent", "discountPercentage"]),
    currency: firstString(item, ["currency", "priceCurrency", "currencyId", "currency_id"]) || "COP",
    url: firstString(item, ["url", "link", "href", "permalink", "itemUrl"]),
    imageUrl: firstString(item, ["image", "imageUrl", "thumbnail", "picture", "pictureUrl"])
  };
}

function firstString(item, keys) {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && cleanText(value)) {
      return value;
    }
  }
  return null;
}

function firstMoney(item, keys) {
  for (const key of keys) {
    const value = item[key];
    const parsed = parseMoney(moneyValue(value));
    if (parsed) {
      return parsed;
    }
  }
  return null;
}

function moneyValue(value) {
  if (!value || typeof value !== "object") {
    return value;
  }

  return value.value
    ?? value.amount
    ?? value.price
    ?? value.centAmount
    ?? value.fraction
    ?? value.displayAmount
    ?? null;
}

function dedupeLooseOffers(offers) {
  const seen = new Set();
  return offers.filter((offer) => {
    const key = `${cleanText(offer.title).toLowerCase()}|${offer.url || ""}|${offer.price}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parsePossiblyManyJsonObjects(raw) {
  const cleaned = cleanText(raw);
  const parsed = safeJsonParse(cleaned);
  return parsed ? [parsed] : [];
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
