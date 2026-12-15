/**
 * Schnittstelle fuer die spaetere Monetarisierung (nur vorbereitet, nicht aktiv).
 * Geplant: Stripe Checkout ueber eine Cloudflare Pages Function, Freischaltung erst nach
 * serverseitig geprueftem Webhook. Kaeufe von Kindern brauchen eine Bestaetigung Erwachsener.
 */
export interface ShopProvider {
  readonly enabled: boolean;
  startCheckout(productId: string): Promise<void>;
}

class DisabledShop implements ShopProvider {
  readonly enabled = false;
  async startCheckout(): Promise<void> {
    throw new Error('Shop ist deaktiviert (SHOP_ENABLED=false).');
  }
}

// Sobald SHOP_ENABLED aktiv wird, kommt hier der Stripe-Provider hin.
export const shop: ShopProvider = new DisabledShop();
