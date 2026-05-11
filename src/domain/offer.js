import { createHash } from "node:crypto";

export function normalizeOffer(input) {
  const title = cleanText(input.title);
  const url = normalizeUrl(input.url);
  const price = parseMoney(input.price);
  const originalPrice = parseMoney(input.originalPrice);
  const discountPercent = parseDiscount(input.discountPercent, price, originalPrice);

  if (!title || !price) {
    return null;
  }

  return {
    id: buildOfferId(input.source, url, title),
    source: input.source,
    query: input.query,
    title,
    price,
    originalPrice,
    discountPercent,
    currency: input.currency || "COP",
    url,
    imageUrl: normalizeUrl(input.imageUrl),
    scrapedAt: input.scrapedAt || new Date().toISOString()
  };
}

export function parseMoney(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value);
  }

  const text = String(value)
    .replace(/\s/g, "")
    .replace(/[^\d.,-]/g, "");

  if (!text) {
    return null;
  }

  const normalized = text.includes(",") && text.includes(".")
    ? text.replace(/\./g, "").replace(",", ".")
    : text.replace(/[,.](?=\d{3}(\D|$))/g, "");

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export function parseDiscount(value, price, originalPrice) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value);
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace("%", "").replace(",", "."));
    if (Number.isFinite(parsed)) {
      return Math.round(parsed);
    }
  }

  if (price && originalPrice && originalPrice > price) {
    return Math.round(((originalPrice - price) / originalPrice) * 100);
  }

  return null;
}

export function cleanText(value) {
  return decodeHtml(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function decodeHtml(value = "") {
  return String(value)
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&#36;/g, "$")
    .replace(/&#x24;/gi, "$")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function normalizeUrl(value) {
  if (!value) {
    return null;
  }

  return decodeHtml(String(value)).trim();
}

function buildOfferId(source, url, title) {
  const stableKey = [source, url || title].join(":");
  return createHash("sha1").update(stableKey).digest("hex").slice(0, 16);
}
