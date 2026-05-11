import { AlkostoSource } from "./alkostoSource.js";
import { EnjoyVideoGamesSource } from "./enjoyVideoGamesSource.js";
import { ExitoSource } from "./exitoSource.js";
import { MercadoLibreSource } from "./mercadoLibreSource.js";
import { VideoGamerMedellinSource } from "./videoGamerMedellinSource.js";

export const sourceRegistry = {
  alkosto: new AlkostoSource(),
  enjoyvideogames: new EnjoyVideoGamesSource(),
  exito: new ExitoSource(),
  mercadolibre: new MercadoLibreSource(),
  videogamermedellin: new VideoGamerMedellinSource()
};

export function getSources(sourceIds = Object.keys(sourceRegistry)) {
  const ids = sourceIds?.length ? sourceIds : Object.keys(sourceRegistry);

  return ids.map((sourceId) => {
    const source = sourceRegistry[sourceId];
    if (!source) {
      throw new Error(`Fuente no soportada: ${sourceId}`);
    }
    return source;
  });
}
