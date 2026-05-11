import test from "node:test";
import assert from "node:assert/strict";
import { getSources } from "../src/sources/index.js";

test("getSources defaults to all registered sources when none are provided", () => {
  const sources = getSources(null);
  assert.deepEqual(
    sources.map((source) => source.id).sort(),
    ["alkosto", "enjoyvideogames", "exito", "mercadolibre", "videogamermedellin"]
  );
});
