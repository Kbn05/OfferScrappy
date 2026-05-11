import { cleanText, decodeHtml, parseMoney } from "../domain/offer.js";

export function extractMercadoLibreCards(html) {
  const chunks = html.split(/ui-search-layout__item|poly-card/gi);
  const offers = [];

  for (const chunk of chunks) {
    const title = pickFirst(chunk, [
      /class=["'][^"']*(?:poly-component__title|ui-search-item__title)[^"']*["'][^>]*>([\s\S]*?)</i,
      /aria-label=["']([^"']{8,160})["']/i
    ]);
    const url = pickFirst(chunk, [
      /href=["'](https?:\/\/[^"']*mercadolibre[^"']+)["']/i
    ]);
    const price = pickFirst(chunk, [
      /class=["'][^"']*andes-money-amount__fraction[^"']*["'][^>]*>([\d.,]+)</i,
      /\$\s*([\d.,]+)/i
    ]);
    const discountPercent = pickFirst(chunk, [
      /(\d{1,2})\s*%\s*OFF/i,
      /(\d{1,2})\s*%\s*descuento/i
    ]);

    if (title && price) {
      offers.push({
        title,
        price,
        discountPercent,
        url
      });
    }
  }

  return dedupe(offers);
}

export function extractGenericProductCards(html) {
  const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{0,800}?)<\/a>/gi)];
  const offers = [];

  for (const [, url, body] of anchors) {
    const text = cleanText(body);
    const price = text.match(/\$\s*([\d.,]+)/)?.[1];
    const title = text.replace(/\$\s*[\d.,]+.*/, "").trim();

    if (title.length >= 8 && price && parseMoney(price)) {
      offers.push({ title, price, url: decodeHtml(url) });
    }
  }

  return dedupe(offers);
}

export function extractWooCommerceCards(html, baseUrl = null) {
  const cardStarts = findProductCardStarts(html);
  const offers = [];

  for (let index = 0; index < cardStarts.length; index += 1) {
    const start = cardStarts[index].index;
    const end = cardStarts[index + 1]?.index ?? html.length;
    const card = html.slice(start, end);
    const title = pickFirst(card, [
      /class=["'][^"']*woocommerce-loop-product__title[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i,
      /class=["'][^"']*wd-entities-title[^"']*["'][^>]*>[\s\S]*?<a\b[^>]*>([\s\S]*?)<\/a>/i,
      /class=["'][^"']*wd-entities-title[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i,
      /class=["'][^"']*wc-block-components-product-name[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i,
      /aria-label=["']([^"']{8,180})["']/i,
      /<h2\b[^>]*>([\s\S]*?)<\/h2>/i,
      /<h3\b[^>]*>([\s\S]*?)<\/h3>/i
    ]);
    const url = pickFirstRaw(card, [
      /<a\b[^>]*href=["']([^"']+)["']/i
    ]);
    const priceBlock = pickFirstRaw(card, [
      /<span\b[^>]*class=["'][^"']*price[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
      /class=["'][^"']*price[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
      /class=["'][^"']*price[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
    ]);
    let prices = extractPrices(priceBlock || card);
    if (!prices.price && priceBlock) {
      prices = extractPrices(card);
    }
    const imageUrl = pickFirstRaw(card, [
      /data-image-url=["']([^"']+)["']/i,
      /<img\b[^>]*(?:data-src|src)=["']([^"']+)["']/i
    ]);

    if (title && prices.price) {
      offers.push({
        title,
        price: prices.price,
        originalPrice: prices.originalPrice,
        url: absoluteUrl(baseUrl, decodeHtml(url)),
        imageUrl: absoluteUrl(baseUrl, decodeHtml(imageUrl))
      });
    }
  }

  return dedupe(offers);
}

function findProductCardStarts(html) {
  return [...html.matchAll(/<(?:li|div)\b[^>]*class=["']([^"']+)["'][^>]*>/gi)]
    .filter((match) => {
      const classes = match[1].split(/\s+/);
      return classes.includes("product")
        || classes.includes("wc-block-product")
        || classes.includes("wd-product");
    });
}

function extractPrices(html = "") {
  const text = cleanText(html);
  const matches = [...text.matchAll(/\$\s*[\d.,]+/g)].map(([value]) => value);
  const delMatch = html.match(/<del[^>]*>([\s\S]*?)<\/del>/i);
  const insMatch = html.match(/<ins[^>]*>([\s\S]*?)<\/ins>/i);

  if (delMatch && insMatch) {
    return {
      originalPrice: cleanText(delMatch[1]).match(/\$\s*[\d.,]+/)?.[0],
      price: cleanText(insMatch[1]).match(/\$\s*[\d.,]+/)?.[0]
    };
  }

  return {
    price: matches.at(-1) || null,
    originalPrice: matches.length > 1 ? matches[0] : null
  };
}

function pickFirstRaw(html, patterns) {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

function pickFirst(html, patterns) {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return cleanText(match[1]);
    }
  }
  return null;
}

function dedupe(offers) {
  const seen = new Set();
  return offers.filter((offer) => {
    const key = `${offer.title.toLowerCase()}|${offer.url || ""}|${offer.price}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function absoluteUrl(baseUrl, value) {
  if (!value) return null;
  if (!baseUrl || /^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}
