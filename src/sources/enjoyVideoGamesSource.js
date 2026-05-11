import { WooCommerceSource } from "./woocommerceSource.js";

export class EnjoyVideoGamesSource extends WooCommerceSource {
  constructor() {
    super({
      id: "enjoyvideogames",
      name: "Enjoy Video Games",
      baseUrl: "https://enjoyvideogames.com.co"
    });
  }
}
