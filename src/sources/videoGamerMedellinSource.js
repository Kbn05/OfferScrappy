import { WooCommerceSource } from "./woocommerceSource.js";

export class VideoGamerMedellinSource extends WooCommerceSource {
  constructor() {
    super({
      id: "videogamermedellin",
      name: "Video Gamer Medellin",
      baseUrl: "https://videogamermedellin.com"
    });
  }
}
