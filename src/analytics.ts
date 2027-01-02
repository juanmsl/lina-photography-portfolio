type GtagWindow = { gtag?: (command: 'event', name: string) => void };

/**
 * Sends an event to Google Analytics. `gtag` only exists on linanieto.com (see
 * index.html), so anywhere else this does nothing. Never send personal data.
 *
 * - generate_lead: a quote request was sent (GA4's recommended name).
 * - whatsapp_click: a WhatsApp button was pressed.
 */
export const trackEvent = (name: 'generate_lead' | 'whatsapp_click') => (window as GtagWindow).gtag?.('event', name);
