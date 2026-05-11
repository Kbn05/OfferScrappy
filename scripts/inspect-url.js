#!/usr/bin/env node

const url = process.argv[2];
const terms = process.argv.slice(3);

if (!url) {
  console.error("Uso: node scripts/inspect-url.js <url> [terminos...]");
  process.exitCode = 1;
} else {
  const response = await fetch(url, {
    headers: {
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "accept-language": "es-CO,es;q=0.9,en;q=0.7",
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36"
    }
  });
  const html = await response.text();
  const needles = terms.length ? terms : ["product", "price", "captcha", "robot", "blocked"];

  console.log(`status ${response.status} bytes ${html.length}`);
  for (const term of needles) {
    const exactIndex = html.indexOf(term);
    const index = exactIndex >= 0 ? exactIndex : html.toLowerCase().indexOf(term.toLowerCase());
    console.log(`\n--- ${term} ${index}`);
    console.log(index >= 0 ? html.slice(Math.max(0, index - 300), index + 10000) : "not found");
  }
}
