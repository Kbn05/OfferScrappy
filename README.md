# offers_crappy

Scraper configurable para consultar precios y ofertas en ecommerce como MercadoLibre, Alkosto y Exito.

En esta primera version el foco esta en consultar y normalizar resultados. La persistencia diaria en base de datos queda preparada para una siguiente etapa.

## Uso rapido

```bash
npm run search -- --query monitores --query consolas --max 5 --json
```

Si PowerShell bloquea `npm.ps1`, usa:

```bash
npm.cmd run search -- --query monitores --query consolas --max 5 --json
```

O directamente:

```bash
node src/cli.js --query monitores --query consolas --max 5 --json
```

Para diagnosticar una fuente que responde sin resultados:

```bash
node src/cli.js --query monitores --source mercadolibre --max 5 --json --debug
```

Tambien puedes usar un archivo de configuracion:

```bash
npm run search -- --config config/searches.example.json --json
```

## Fuentes soportadas

- `mercadolibre`
- `alkosto`
- `exito`
- `enjoyvideogames`
- `videogamermedellin`

Cada fuente vive como adaptador independiente en `src/sources`, para que los cambios de una tienda no rompan las demas.
MercadoLibre usa la pagina de listado (`https://listado.mercadolibre.com.co/<busqueda>?sb=all_mercadolibre#D[A:<busqueda>]`).
Exito usa endpoints publicos de VTEX antes de intentar HTML, porque la pagina `/s?q=...` renderiza skeletons y carga productos por API en el navegador.
Enjoy Video Games y Video Gamer Medellin usan parser WooCommerce/WordPress sobre HTML.

## Salida

Cada resultado se normaliza con esta forma:

```json
{
  "source": "mercadolibre",
  "query": "monitores",
  "title": "Monitor ...",
  "price": 699900,
  "originalPrice": 899900,
  "discountPercent": 22,
  "currency": "COP",
  "url": "https://...",
  "scrapedAt": "2026-05-10T..."
}
```

## Probar sin internet

```bash
npm test
```

Alternativa en PowerShell:

```bash
npm.cmd test
```
