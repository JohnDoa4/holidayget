/**
 * Event Manager
 *
 * Features:
 * - One global listener instead of N duplicates
 * - scroll: immediate by default (no debounce)
 * - resize: debounced by default (100ms delay)
 * - Auto-cleanup for dynamic content (Load More, AJAX)
 * - Duplicate protection and error handling
 *
 * @example
 * import eventManager from '<path>/eventManager.js';
 *
 * // scroll - immediate by default (fires immediately)
 * eventManager.register('scroll', closeDropdown, 'dropdown');
 * eventManager.register('scroll', updateHeader, 'header');
 *
 * // resize - debounced by default (fires 100ms after stop)
 * eventManager.register('resize', recalculateGrid, 'grid');
 * eventManager.register('resize', reinitSlider, 'slider');
 *
 * // Override defaults (rarely needed)
 * eventManager.register('scroll', heavyCalc, 'calc', { debounce: true });
 * eventManager.register('resize', updateVh, 'vh', { debounce: false });
 *
 * // Load More with auto-cleanup
 * const unsubscribe = eventManager.register('scroll', loadMore, 'infinite');
 * // On removal: unsubscribe();
 */

class EventManager {
  constructor() {
    // Event handlers: { 'click': [{handler, context, debounce}], ... }
    this.handlers = {};

    // Track initialized global listeners
    this.initialized = new Set();
  }

  /**
   * Registers an event handler
   *
   * @param {string} eventType - Event type ('click', 'scroll', 'keydown', etc.)
   * @param {Function} handler - Handler function
   * @param {string} context - Context for debugging (optional)
   * @param {Object} options - Additional options
   * @param {boolean} options.debounce - Enable debounce
   *                                     (default: false for scroll, true for resize)
   * @returns {Function} Unsubscribe function (for dynamic content)
   */
  register(eventType, handler, context = 'global', options = {}) {
    const { debounce = eventType === 'resize' } = options;

    // Create array for new event type
    if (!this.handlers[eventType]) {
      this.handlers[eventType] = [];
    }

    // Prevent duplicates
    const exists = this.handlers[eventType].some((h) => h.handler === handler);
    if (!exists) {
      this.handlers[eventType].push({ handler, context, debounce });
    }

    // Initialize global listener (if not created yet)
    this.initListener(eventType);

    // Return unsubscribe function
    return () => this.unregister(eventType, handler);
  }

  /**
   * Removes an event handler
   *
   * @param {string} eventType - Event type
   * @param {Function} handler - Handler function to remove
   */
  unregister(eventType, handler) {
    if (!this.handlers[eventType]) return;

    this.handlers[eventType] = this.handlers[eventType].filter(
      (h) => h.handler !== handler,
    );
  }

  /**
   * Initializes a global listener for event type
   * @private
   */
  initListener(eventType) {
    // Exit if listener already exists
    if (this.initialized.has(eventType)) return;

    // Determine target and options
    const target = ['scroll', 'resize'].includes(eventType) ? window : document;
    const options = ['scroll', 'resize'].includes(eventType) ? { passive: true } : {};

    // Timeout for debounce (in closure, not in class instance)
    let timeout;

    // Create ONE global listener
    target.addEventListener(eventType, (e) => {
      const handlers = this.handlers[eventType];
      if (!handlers || handlers.length === 0) return;

      // For scroll/resize: separate immediate and debounced handlers
      if (['scroll', 'resize'].includes(eventType)) {
        // 1. Execute immediate handlers (WITHOUT debounce) - most cases
        handlers
          .filter((h) => !h.debounce)
          .forEach(({ handler, context }) => {
            try {
              handler(e);
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error(`❌ Error in ${eventType} (${context}):`, error);
            }
          });

        // 2. Debounced handlers (WITH debounce) - rare cases
        const debouncedHandlers = handlers.filter((h) => h.debounce);
        if (debouncedHandlers.length > 0) {
          clearTimeout(timeout);
          timeout = setTimeout(() => {
            debouncedHandlers.forEach(({ handler, context }) => {
              try {
                handler(e);
              } catch (error) {
                // eslint-disable-next-line no-console
                console.error(`❌ Error in ${eventType} (${context}):`, error);
              }
            });
          }, 100);
        }
      } else {
        // For other events - execute immediately
        handlers.forEach(({ handler, context }) => {
          try {
            handler(e);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error(`❌ Error in ${eventType} (${context}):`, error);
          }
        });
      }
    }, options);

    // Mark as initialized
    this.initialized.add(eventType);
  }

  /**
   * Debug method: shows EventManager state
   * Usage: eventManager.debug() in browser console
   */
  debug() {
    /* eslint-disable no-console */
    const totalHandlers = Object.values(this.handlers)
      .reduce((sum, handlers) => sum + handlers.length, 0);

    console.group('🔍 Event Manager Debug');
    console.log(`Total handlers: ${totalHandlers}`);
    console.log(`Initialized events: ${this.initialized.size}`);
    console.log('---');

    Object.entries(this.handlers).forEach(([event, handlers]) => {
      if (handlers.length === 0) return;

      console.group(`${event} (${handlers.length} handler${handlers.length > 1 ? 's' : ''})`);

      handlers.forEach(({ context, debounce }) => {
        let badge = '';

        if (['scroll', 'resize'].includes(event)) {
          badge = debounce ? '[debounced]' : '[immediate]';
        }

        console.log(`- ${context} ${badge}`.trim());
      });

      console.groupEnd();
    });

    console.groupEnd();
  }
}

export default new EventManager();
