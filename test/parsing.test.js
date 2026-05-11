import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOffer, parseMoney } from "../src/domain/offer.js";
import { extractJsonLdOffers, extractNextDataOffers } from "../src/parsing/embeddedData.js";
import { extractMercadoLibreCards, extractWooCommerceCards } from "../src/parsing/htmlFallbacks.js";

test("parseMoney normalizes Colombian price strings", () => {
  assert.equal(parseMoney("$ 1.299.900"), 1299900);
  assert.equal(parseMoney("699,900"), 699900);
  assert.equal(parseMoney(499900), 499900);
});

test("normalizeOffer calculates discounts when original price exists", () => {
  const offer = normalizeOffer({
    source: "test",
    query: "monitor",
    title: "Monitor 27 pulgadas",
    price: "$ 800.000",
    originalPrice: "$ 1.000.000"
  });

  assert.equal(offer.discountPercent, 20);
  assert.equal(offer.currency, "COP");
});

test("extractJsonLdOffers reads ItemList product offers", () => {
  const html = `
    <script type="application/ld+json">
      {
        "@type": "ItemList",
        "itemListElement": [
          {
            "item": {
              "@type": "Product",
              "name": "Consola X",
              "url": "https://example.com/consola",
              "offers": { "price": "1599900", "priceCurrency": "COP" }
            }
          }
        ]
      }
    </script>`;

  const offers = extractJsonLdOffers(html);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].title, "Consola X");
  assert.equal(offers[0].price, "1599900");
});

test("extractNextDataOffers finds product-like objects deeply nested", () => {
  const html = `
    <script id="__NEXT_DATA__" type="application/json">
      {
        "props": {
          "pageProps": {
            "products": [
              { "productName": "Monitor Gamer", "sellingPrice": 799900, "listPrice": 999900, "url": "https://example.com/monitor" }
            ]
          }
        }
      }
    </script>`;

  const offers = extractNextDataOffers(html);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].title, "Monitor Gamer");
  assert.equal(offers[0].originalPrice, 999900);
});

test("extractNextDataOffers reads nested price amounts", () => {
  const html = `
    <script id="__NEXT_DATA__" type="application/json">
      {
        "props": {
          "items": [
            {
              "title": "Monitor 24 IPS",
              "price": { "amount": 599900, "currency_id": "COP" },
              "permalink": "https://example.com/monitor-ips"
            }
          ]
        }
      }
    </script>`;

  const offers = extractNextDataOffers(html);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].price, 599900);
  assert.equal(offers[0].url, "https://example.com/monitor-ips");
});

test("extractMercadoLibreCards reads common listing markup", () => {
  const html = `
    <li class="ui-search-layout__item">
      <a href="https://articulo.mercadolibre.com.co/test">
        <h2 class="poly-component__title">Monitor Curvo 27</h2>
        <span class="andes-money-amount__fraction">699.900</span>
        <span>15% OFF</span>
      </a>
    </li>`;

  const offers = extractMercadoLibreCards(html);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].title, "Monitor Curvo 27");
  assert.equal(offers[0].discountPercent, "15");
}
);

test("extractWooCommerceCards reads product cards with sale prices", () => {
  const html = `
    <ul class="products">
      <li class="product">
        <a href="/producto/ps5">
          <img src="/ps5.jpg" />
          <h2 class="woocommerce-loop-product__title">Consola PS5</h2>
          <span class="price"><del>$3.200.000</del><ins>$2.900.000</ins></span>
        </a>
      </li>
    </ul>`;

  const offers = extractWooCommerceCards(html, "https://example.com");
  assert.deepEqual(offers, [
    {
      title: "Consola PS5",
      price: "$2.900.000",
      originalPrice: "$3.200.000",
      url: "https://example.com/producto/ps5",
      imageUrl: "https://example.com/ps5.jpg"
    }
  ]);
});

test("extractWooCommerceCards reads Woodmart product cards", () => {
  const html = `
    <div class="wd-product product-grid-item product" data-id="1">
      <div class="wd-product-grid-slide" data-image-url="https://example.com/portal.jpg"></div>
      <div class="product-element-bottom">
        <h3 class="wd-entities-title"><a href="https://example.com/product/portal">Sony PlayStation Portal White</a></h3>
        <span class="price">
          <del><span class="woocommerce-Price-amount amount"><bdi><span class="woocommerce-Price-currencySymbol">&#36;</span>&nbsp;899.000</bdi></span></del>
          <ins><span class="woocommerce-Price-amount amount"><bdi><span class="woocommerce-Price-currencySymbol">&#36;</span>&nbsp;789.000</bdi></span></ins>
        </span>
      </div>
    </div>`;

  const offers = extractWooCommerceCards(html, "https://example.com");
  assert.deepEqual(offers, [
    {
      title: "Sony PlayStation Portal White",
      price: "$ 789.000",
      originalPrice: "$ 899.000",
      url: "https://example.com/product/portal",
      imageUrl: "https://example.com/portal.jpg"
    }
  ]);
});
