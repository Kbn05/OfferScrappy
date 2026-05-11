#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { searchOffers } from "./searchOffers.js";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = args.config ? await readConfig(args.config) : {};

  const queries = args.query.length ? args.query : config.queries;
  if (!queries?.length) {
    throw new Error("Indica al menos una busqueda con --query o mediante --config");
  }

  const { results, errors, warnings, diagnostics } = await searchOffers({
    queries,
    sources: args.source.length ? args.source : config.sources,
    maxResults: args.max ? Number(args.max) : config.maxResults ?? 10,
    timeoutMs: args.timeout ? Number(args.timeout) : 15000,
    debug: args.debug
  });

  if (args.json) {
    console.log(JSON.stringify({ results, errors, warnings, diagnostics }, null, 2));
    return;
  }

  printTable(results);
  if (warnings.length) {
    console.error("\nAdvertencias:");
    for (const warning of warnings) {
      console.error(`- ${warning.source} / ${warning.query}: ${warning.message}`);
    }
  }
  if (errors.length) {
    console.error("\nFuentes con error:");
    for (const error of errors) {
      console.error(`- ${error.source} / ${error.query}: ${error.message}`);
    }
  }
}

function parseArgs(argv) {
  const parsed = {
    query: [],
    source: [],
    config: null,
    max: null,
    timeout: null,
    json: false,
    debug: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--query" || arg === "-q") parsed.query.push(argv[++index]);
    else if (arg === "--source" || arg === "-s") parsed.source.push(argv[++index]);
    else if (arg === "--config" || arg === "-c") parsed.config = argv[++index];
    else if (arg === "--max" || arg === "-m") parsed.max = argv[++index];
    else if (arg === "--timeout") parsed.timeout = argv[++index];
    else if (arg === "--json") parsed.json = true;
    else if (arg === "--debug") parsed.debug = true;
    else throw new Error(`Argumento no reconocido: ${arg}`);
  }

  return parsed;
}

async function readConfig(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

function printTable(results) {
  if (!results.length) {
    console.log("No se encontraron ofertas.");
    return;
  }

  for (const offer of results) {
    const discount = offer.discountPercent ? ` (${offer.discountPercent}% off)` : "";
    console.log(`[${offer.source}] ${offer.title}`);
    console.log(`  ${formatCop(offer.price)}${discount}`);
    if (offer.url) console.log(`  ${offer.url}`);
  }
}

function formatCop(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(value);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
