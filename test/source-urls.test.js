import test from "node:test";
import assert from "node:assert/strict";
import { AlkostoSource, extractAlgoliaConfig } from "../src/sources/alkostoSource.js";
import { EnjoyVideoGamesSource } from "../src/sources/enjoyVideoGamesSource.js";
import { ExitoSource } from "../src/sources/exitoSource.js";
import { VideoGamerMedellinSource } from "../src/sources/videoGamerMedellinSource.js";

test("AlkostoSource builds the expected search URL", () => {
  const source = new AlkostoSource();
  assert.equal(
    source.buildSearchUrl("ps5"),
    "https://www.alkosto.com/search?text=ps5"
  );
});

test("extractAlgoliaConfig reads public Algolia settings from HTML", () => {
  const html = `
    <script>
      window.maps = { apiKey: "AIzaWrongGoogleKey" };
      window.algolia = {
        applicationId: "ABC123",
        searchApiKey: "abc123key",
        indexName: "alkosto_products"
      };
    </script>`;

  assert.deepEqual(extractAlgoliaConfig(html), {
    applicationId: "ABC123",
    searchApiKey: "abc123key",
    indexName: "alkosto_products"
  });
});

test("AlkostoSource maps Algolia hits to raw offers", () => {
  const source = new AlkostoSource();
  const offers = source.extractRawSearchResults({
    results: [
      {
        hits: [
          {
            name_text_es: "Consola PS5",
            pricevalue_cop_double: 2799900,
            pricebeforediscounts_cop_double: 3199900,
            discountPercentage: 13,
            url_es_string: "/consola-ps5/p",
            "img-310wx310h_string": "https://example.com/ps5.jpg"
          }
        ]
      }
    ]
  });

  assert.deepEqual(offers, [
    {
      title: "Consola PS5",
      price: 2799900,
      originalPrice: 3199900,
      discountPercent: 13,
      currency: "COP",
      url: "https://www.alkosto.com/consola-ps5/p",
      imageUrl: "https://example.com/ps5.jpg"
    }
  ]);
});

test("ExitoSource builds the expected search URL with ranking sort", () => {
  const source = new ExitoSource();
  assert.equal(
    source.buildSearchUrl("ps5pro"),
    "https://www.exito.com/s?q=ps5pro&sort=score_desc&page=0"
  );
});

test("ExitoSource builds VTEX API candidate URLs", () => {
  const source = new ExitoSource();
  assert.deepEqual(source.buildApiSearchUrls("ps5", 20), [
    "https://www.exito.com/api/catalog_system/pub/products/search?ft=ps5&_from=0&_to=19&O=OrderByScoreDESC",
    "https://www.exito.com/api/io/_v/api/intelligent-search/product_search/?query=ps5&page=0&count=20&sort=score_desc&locale=es-CO"
  ]);
});

test("ExitoSource maps VTEX catalog products to raw offers", () => {
  const source = new ExitoSource();
  const offers = source.extractRawSearchResults([
    {
      productName: "Consola PS5 Pro",
      link: "https://www.exito.com/consola-ps5-pro/p",
      items: [
        {
          images: [{ imageUrl: "https://example.com/ps5.jpg" }],
          sellers: [
            {
              commertialOffer: {
                Price: 3199900,
                ListPrice: 3499900
              }
            }
          ]
        }
      ]
    }
  ]);

  assert.deepEqual(offers, [
    {
      title: "Consola PS5 Pro",
      price: 3199900,
      originalPrice: 3499900,
      currency: "COP",
      url: "https://www.exito.com/consola-ps5-pro/p",
      imageUrl: "https://example.com/ps5.jpg"
    }
  ]);
});

test("EnjoyVideoGamesSource builds a WooCommerce product search URL", () => {
  const source = new EnjoyVideoGamesSource();
  assert.equal(
    source.buildSearchUrl("ps5"),
    "https://enjoyvideogames.com.co/?s=ps5&post_type=product"
  );
});

test("VideoGamerMedellinSource builds a WooCommerce product search URL", () => {
  const source = new VideoGamerMedellinSource();
  assert.equal(
    source.buildSearchUrl("ps5"),
    "https://videogamermedellin.com/?s=ps5&post_type=product"
  );
});
