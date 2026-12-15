/** Feature-Flags, zur Build-Zeit aus VITE_* gelesen. */
export const SHOP_ENABLED = import.meta.env.VITE_SHOP_ENABLED === 'true';
