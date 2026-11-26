/**
 * ANVAYA – Client-side Cashfree Web Checkout SDK v3 Loader
 * 
 * Provides a resilient singleton loader for the Cashfree Web SDK (v3).
 * Ensures safe execution in Next.js App Router (SSR, client navigation, re-renders),
 * eliminates race conditions, handles caching, and provides retries with timeouts.
 * 
 * Target Script: https://sdk.cashfree.com/js/v3/cashfree.js
 * Environment: SANDBOX (default) or PRODUCTION
 */

const CASHFREE_V3_SCRIPT_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';
const SCRIPT_TIMEOUT_MS = 10000; // 10 seconds timeout
const MAX_LOAD_RETRIES = 3;

let cashfreeSdkPromise = null;
let cachedCashfreeInstance = null;
let cachedMode = null;

/**
 * Checks whether window.Cashfree is already defined in the global browser scope
 * @returns {boolean}
 */
export function isCashfreeAvailable() {
  return (
    typeof window !== 'undefined' &&
    typeof window.Cashfree === 'function'
  );
}

/**
 * Finds any existing Cashfree script tag in the document
 * @returns {HTMLScriptElement|null}
 */
function findCashfreeScript() {
  if (typeof document === 'undefined') return null;
  const scripts = document.querySelectorAll(`script[src*="cashfree.js"]`);
  for (let i = 0; i < scripts.length; i++) {
    const s = scripts[i];
    if (s.src && s.src.includes('sdk.cashfree.com/js/v3')) {
      return s;
    }
  }
  return null;
}

/**
 * Injects the Cashfree SDK script tag into the document head/body
 * @returns {HTMLScriptElement}
 */
function injectCashfreeScript() {
  if (typeof document === 'undefined') {
    throw new Error('Cannot inject script in a server-side environment.');
  }

  const script = document.createElement('script');
  script.src = CASHFREE_V3_SCRIPT_URL;
  script.async = true;
  script.setAttribute('data-source', 'anvaya-cashfree-loader');

  const target = document.head || document.body || document.documentElement;
  target.appendChild(script);
  return script;
}

/**
 * Low-level promise that loads the Cashfree JavaScript bundle and resolves with window.Cashfree
 * @returns {Promise<Function>} Resolves with window.Cashfree constructor
 */
export function loadCashfreeScript() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  // If already available globally, return immediately
  if (isCashfreeAvailable()) {
    return Promise.resolve(window.Cashfree);
  }

  // If already loading, return existing singleton promise
  if (cashfreeSdkPromise !== null) {
    return cashfreeSdkPromise;
  }

  cashfreeSdkPromise = new Promise((resolve, reject) => {
    let attempts = 0;
    let pollInterval = null;
    let timeoutTimer = null;

    function cleanup() {
      if (pollInterval) clearInterval(pollInterval);
      if (timeoutTimer) clearTimeout(timeoutTimer);
    }

    function checkReady() {
      if (isCashfreeAvailable()) {
        cleanup();
        resolve(window.Cashfree);
        return true;
      }
      return false;
    }

    if (checkReady()) return;

    // Safety polling interval: checks every 100ms in case script executed without event triggering
    pollInterval = setInterval(() => {
      checkReady();
    }, 100);

    // Timeout guard: reject if script takes longer than SCRIPT_TIMEOUT_MS
    timeoutTimer = setTimeout(() => {
      cleanup();
      if (!checkReady()) {
        cashfreeSdkPromise = null; // Allow retry on next invocation
        reject(
          new Error(
            'Cashfree Payment Gateway initialization timed out. Please check your internet connection and try again.'
          )
        );
      }
    }, SCRIPT_TIMEOUT_MS);

    function attachScript(scriptElement) {
      function onLoad() {
        if (checkReady()) return;
        // Small delay in case global takes a tick to attach
        setTimeout(() => {
          if (!checkReady()) {
            attempts++;
            if (attempts < MAX_LOAD_RETRIES) {
              retryInjection();
            } else {
              cleanup();
              cashfreeSdkPromise = null;
              reject(new Error('Cashfree SDK loaded but Cashfree object was not initialized on window.'));
            }
          }
        }, 50);
      }

      function onError() {
        attempts++;
        if (attempts < MAX_LOAD_RETRIES) {
          retryInjection();
        } else {
          cleanup();
          cashfreeSdkPromise = null;
          reject(new Error('Failed to load Cashfree Payment SDK. Please verify connectivity or disable ad-blockers.'));
        }
      }

      function retryInjection() {
        if (scriptElement && scriptElement.parentNode) {
          scriptElement.parentNode.removeChild(scriptElement);
        }
        setTimeout(() => {
          const freshScript = injectCashfreeScript();
          attachScript(freshScript);
        }, 200);
      }

      scriptElement.addEventListener('load', onLoad);
      scriptElement.addEventListener('error', onError);
    }

    try {
      let script = findCashfreeScript();
      if (!script) {
        script = injectCashfreeScript();
      }
      attachScript(script);
    } catch (err) {
      cleanup();
      cashfreeSdkPromise = null;
      reject(err);
    }
  });

  return cashfreeSdkPromise;
}

/**
 * Initializes and returns an instance of the Cashfree SDK
 * 
 * @param {Object} [options]
 * @param {'sandbox'|'production'} [options.mode='sandbox']
 * @returns {Promise<Object>} Cashfree client instance with .checkout()
 */
export async function loadCashfreeSdk(options = { mode: 'sandbox' }) {
  const mode = options?.mode || 'sandbox';

  if (cachedCashfreeInstance && cachedMode === mode && isCashfreeAvailable()) {
    return cachedCashfreeInstance;
  }

  const CashfreeConstructor = await loadCashfreeScript();

  if (!CashfreeConstructor || typeof CashfreeConstructor !== 'function') {
    throw new Error('Cashfree SDK is not available in current environment.');
  }

  const instance = CashfreeConstructor({
    mode: mode,
  });

  cachedCashfreeInstance = instance;
  cachedMode = mode;

  return instance;
}

export default {
  loadCashfreeScript,
  loadCashfreeSdk,
  isCashfreeAvailable,
};
