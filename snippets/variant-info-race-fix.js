/**
 * Variant info race fix — product pages showing the wrong variant's
 * price, image or availability after fast option changes.
 *
 * Where it goes: assets/variant-race-fix.js, loaded on the product
 * template (or pasted into the theme's main product script).
 *
 * The bug: a customer taps Size M, then quickly taps Size L. The
 * theme fires one update per tap. If the M update finishes after the
 * L update, the page ends up showing M's price and image while L is
 * selected. The fix has two parts:
 *
 * 1. Synchronous lookup — the full product JSON is rendered into the
 *    page once by Liquid, so a variant change reads from memory.
 *    No network request, so there is nothing to arrive out of order.
 * 2. Request-token guard — if the theme does fetch (for example a
 *    section-rendering request), every update carries a token and only
 *    the newest token is allowed to touch the page. Older responses
 *    are thrown away.
 *
 * Usage: call VariantRaceFix.init() after the product JSON is on the
 * page. The product JSON must be rendered by Liquid, for example:
 *
 *   <script type="application/json" data-product-json>
 *     {{ product | json }}
 *   </script>
 */

const VariantRaceFix = (() => {
  let product = null;
  let latestRequest = 0;

  /**
   * Read the product JSON that Liquid rendered into the page.
   * This is synchronous — no fetch, no race.
   */
  function loadProductFromPage() {
    const jsonEl = document.querySelector('[data-product-json]');
    if (!jsonEl) {
      console.warn('[variant-race-fix] No [data-product-json] element found on the page.');
      return false;
    }
    try {
      product = JSON.parse(jsonEl.textContent);
      return true;
    } catch (error) {
      console.warn('[variant-race-fix] Could not parse product JSON.', error);
      return false;
    }
  }

  function findVariant(variantId) {
    if (!product || !product.variants) return null;
    return product.variants.find((variant) => String(variant.id) === String(variantId)) || null;
  }

  /**
   * Update the visible variant info from the in-memory product object.
   * This runs synchronously on every option change, so the page can
   * never show a stale variant.
   */
  function updateVariantInfo(variantId) {
    const variant = findVariant(variantId);
    if (!variant) return;

    // Price.
    const priceEl = document.querySelector('[data-variant-price]');
    if (priceEl) {
      priceEl.textContent = formatMoney(variant.price);
    }

    // Availability.
    const availabilityEl = document.querySelector('[data-variant-availability]');
    if (availabilityEl) {
      availabilityEl.textContent = variant.available ? 'In stock' : 'Sold out';
    }

    // Featured image — only swap if this variant has its own image.
    const imageEl = document.querySelector('[data-variant-image]');
    if (imageEl && variant.featured_image) {
      imageEl.src = variant.featured_image.src;
      imageEl.srcset = variant.featured_image.src;
    }

    // Keep the hidden variant input and the Add to cart button in sync.
    const variantInput = document.querySelector('input[name="id"]');
    if (variantInput) variantInput.value = variant.id;
    const addButton = document.querySelector('[data-add-to-cart]');
    if (addButton) addButton.disabled = !variant.available;
  }

  /**
   * Async path with a request-token guard. Use this only when a variant
   * change genuinely needs a network round trip (for example fetching
   * a re-rendered section). Each call takes a new token; when the
   * response arrives, it is applied only if its token is still the
   * newest. A slower, older response is discarded.
   */
  async function updateVariantInfoAsync(variantId, fetchUrl) {
    const requestId = ++latestRequest;
    try {
      const response = await fetch(fetchUrl);
      const html = await response.text();
      // A newer change has already started — throw this one away.
      if (requestId !== latestRequest) return;
      // Apply the fetched HTML here (for example, swap a section's
      // innerHTML). Keep this function small: one job per function.
      document.querySelector('[data-variant-section]').innerHTML = html;
    } catch (error) {
      // A failed request must not leave a stale variant on screen;
      // the synchronous lookup above already shows the right data.
      console.warn('[variant-race-fix] Async variant update failed.', error);
    }
  }

  function formatMoney(cents) {
    // Set the currency to the store's currency (Shopify renders
    // prices in the store currency; 'USD' is the fallback here).
    return (cents / 100).toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
    });
  }

  function init() {
    if (!loadProductFromPage()) return;

    const variantInput = document.querySelector('input[name="id"]');
    if (!variantInput) return;

    // Every variant change updates from memory first — instant, and
    // always the variant the customer actually picked last.
    variantInput.addEventListener('change', () => {
      updateVariantInfo(variantInput.value);
    });

    // Some pickers update the input without firing change; watch the
    // value attribute as a backstop.
    new MutationObserver(() => updateVariantInfo(variantInput.value)).observe(variantInput, {
      attributes: true,
      attributeFilter: ['value'],
    });
  }

  return { init, updateVariantInfo, updateVariantInfoAsync };
})();

document.addEventListener('DOMContentLoaded', () => VariantRaceFix.init());
