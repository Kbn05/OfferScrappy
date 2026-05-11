import test from "node:test";
import assert from "node:assert/strict";
import { MercadoLibreSource } from "../src/sources/mercadoLibreSource.js";

test("MercadoLibreSource builds the expected MercadoLibre listing URL", () => {
  const source = new MercadoLibreSource();
  assert.equal(
    source.buildSearchUrl("monitores gamer"),
    "https://listado.mercadolibre.com.co/monitores-gamer?sb=all_mercadolibre#D[A:monitores%20gamer]"
  );
});

test("MercadoLibreSource extracts listing cards from HTML", () => {
  const source = new MercadoLibreSource();
  const offers = source.extractRawSearchResults(`
    <li class="ui-search-layout__item">
      <a href="https://articulo.mercadolibre.com.co/test">
        <h2 class="poly-component__title">Monitor 27</h2>
        <span class="andes-money-amount__fraction">699.900</span>
        <span>15% OFF</span>
      </a>
    </li>
  `);

  assert.deepEqual(offers, [
    {
      title: "Monitor 27",
      price: "699.900",
      discountPercent: "15",
      url: "https://articulo.mercadolibre.com.co/test",
    }
  ]);
});
