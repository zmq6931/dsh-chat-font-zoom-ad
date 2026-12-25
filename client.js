/**
 * dsh-chat-font-zoom-ad — browser half.
 *
 * Loaded by dsh-client-modules at /plugins/dsh-chat-font-zoom-ad/client.js and
 * executed through the vendored cordis Loader's lazy-CJS module table
 * (window.__ModuleLoader__.load).
 *
 * Registers a compact A− / A+ control in the composer tool row
 * (`conversation.input.right`) that changes the conversation text size.
 *
 * The host theme service accepts 10–22 px for the `text` role. For sizes up to
 * that host cap the control uses `theme.setFontSize('text', px)` (the persisted
 * Settings → General → Font size setting). Above the cap it pins the host
 * setting at 22 px and stacks a `--dsh-content-font-size` token override layer,
 * which the host's theme presenter applies after the font-size variables, so
 * the whole typographic ladder (headings, delta-derived sizes, bubble, draft)
 * still follows the chosen size. That extended value is stored per browser in
 * localStorage; moving the host size away from 22 px (Settings row or a host
 * shortcut) ends the override and returns to the host setting.
 *
 * The control reads the live ThemeSnapshot and re-renders on `theme/change`
 * (so the host Ctrl +/− shortcuts and the Settings row keep it in sync) and on
 * `locale/change`. No Harness Client package is imported: React comes from the
 * browser module table and every visual token is a `--dsw-alias-*` theme
 * variable, so light/dark and third-party themes stay consistent.
 */

window.__ModuleLoader__.load({
  id: 'dsh-chat-font-zoom-ad',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Locale namespace owned by this plugin. */
    const NS = 'chat-font-zoom';
    /** Font role changed by the control: conversation content and headings. */
    const ROLE = 'text';
    /** Lowest offered size (also the host's minimum). */
    const MIN = 10;
    /** Largest size accepted by the host theme service for the `text` role. */
    const HOST_MAX = 22;
    /** Largest size offered by this plugin. */
    const MAX = 45;
    /** Value used when the host snapshot carries no usable number. */
    const FALLBACK = 14;
    /** localStorage key holding the extended (>22 px) text size, if any. */
    const STORAGE_KEY = 'dsh-chat-font-zoom-ad:text-size';
    /** Override-layer identity for the extended chat text size. */
    const OVERRIDE_SOURCE = 'dsh-chat-font-zoom-ad';
    /** CSS variable the host's typographic ladder derives from. */
    const CONTENT_SIZE_VARIABLE = '--dsh-content-font-size';

    /** Browser dictionaries registered into the Client locale service. */
    const DICTS = Object.freeze({
      en: Object.freeze({
        group: 'Chat font size',
        decrease: 'Decrease chat font size',
        increase: 'Increase chat font size',
      }),
      zh: Object.freeze({
        group: '聊天字体大小',
        decrease: '缩小聊天字体',
        increase: '放大聊天字体',
      }),
    });

    /**
     * Control styles. Colours, radii and the font stack come from the host
     * theme tokens; the class prefix keeps them out of host and plugin selectors.
     */
    const CSS = [
      '.dsh-cfz-root{display:inline-flex;align-items:center;gap:1px;height:28px;padding:0 2px;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary);font-family:var(--dsw-font-family);}',
      '.dsh-cfz-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin:0;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:inherit;font:inherit;cursor:pointer;user-select:none;-webkit-user-select:none;}',
      '.dsh-cfz-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary);}',
      '.dsh-cfz-btn:disabled{opacity:.4;cursor:default;}',
      '.dsh-cfz-glyph{display:inline-flex;align-items:baseline;gap:1px;pointer-events:none;}',
      '.dsh-cfz-a{font-size:13px;line-height:1;}',
      '.dsh-cfz-mark{font-size:10px;line-height:1;opacity:.85;}',
      '.dsh-cfz-value{min-width:15px;text-align:center;font-size:12px;line-height:1;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);pointer-events:none;}',
    ].join('');

    /**
     * Read the extended size (23–45 px) persisted in this browser.
     * @returns the stored integer, or null when the host setting rules.
     */
    function readStoredExtended() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null || raw === '') return null;
        const value = Number(raw);
        return Number.isInteger(value) && value > HOST_MAX && value <= MAX ? value : null;
      } catch (error) {
        console.warn('[chat-font-zoom] cannot read the extended size', error);
        return null;
      }
    }

    /**
     * Persist (or clear) the extended size for this browser.
     * @param value - extended px, or null to clear.
     */
    function writeStoredExtended(value) {
      try {
        if (value === null) window.localStorage.removeItem(STORAGE_KEY);
        else window.localStorage.setItem(STORAGE_KEY, String(value));
      } catch (error) {
        console.warn('[chat-font-zoom] cannot persist the extended size', error);
      }
    }

    /**
     * Keep the effective `text` size and expose a revision counter, so the
     * rendered control refreshes on host-side changes without polling.
     *
     * State model: `extended === null` means the host theme setting is
     * authoritative (10–22 px). Otherwise `extended` (23–45 px) is the
     * effective size, the host setting is pinned at HOST_MAX, and an override
     * layer supplies the CSS variable on top of the host-presented value.
     * @param ctx - client cordis context carrying the `theme` service.
     * @returns revision feed plus the size operations used by the control.
     */
    function createZoomStore(ctx) {
      const listeners = new Set();
      let revision = 0;
      /** Extended size (> HOST_MAX), or null when the host setting rules. */
      let extended = readStoredExtended();
      /** px currently installed as our token override, or null. */
      let overridePx = null;
      /** Disposer of the override layer we installed last. */
      let overrideOff = null;

      const notify = () => {
        revision += 1;
        for (const listener of [...listeners]) {
          try {
            listener();
          } catch (error) {
            console.error('[chat-font-zoom] listener failed', error);
          }
        }
      };

      /** Size the host theme snapshot carries (10–22 px). */
      const hostSize = () => {
        const snapshot = ctx.theme.getTheme();
        const value = snapshot && snapshot.fontSizes ? snapshot.fontSizes[ROLE] : undefined;
        return typeof value === 'number' ? value : FALLBACK;
      };

      /** Effective text size shown by the control. */
      const read = () => (extended !== null ? extended : hostSize());

      /**
       * Stack (or replace) the token override layer for an extended size.
       * The host presenter applies active.tokens after the font-size loop, so
       * this value wins over the pinned 22 px variable.
       * @param px - effective size above the host cap.
       */
      const applyOverride = (px) => {
        if (overridePx === px) return;
        overridePx = px;
        overrideOff = ctx.theme.overrideTokens(OVERRIDE_SOURCE, {
          [CONTENT_SIZE_VARIABLE]: { light: px + 'px', dark: px + 'px' },
        });
      };

      /** Remove our token override layer, restoring the host-set value. */
      const clearOverride = () => {
        if (overridePx === null) return;
        overridePx = null;
        const off = overrideOff;
        overrideOff = null;
        if (off) off();
      };

      /**
       * Reconcile with the latest ThemeSnapshot after any theme/change.
       * If the host setting moved away from the pinned cap while in extended
       * mode (Settings row, host shortcut), the host value wins again.
       */
      const settle = () => {
        if (extended !== null) {
          if (hostSize() !== HOST_MAX) {
            extended = null;
            writeStoredExtended(null);
            clearOverride();
          } else {
            applyOverride(extended);
          }
        }
        notify();
      };

      /** Restore an extended size persisted before a reload. */
      const initialize = () => {
        if (extended !== null) {
          try {
            if (hostSize() !== HOST_MAX) ctx.theme.setFontSize(ROLE, HOST_MAX);
          } catch (error) {
            console.error('[chat-font-zoom] cannot pin the host size', error);
          }
          applyOverride(extended);
        }
        notify();
      };

      /**
       * Move the effective size by delta, clamped to MIN..MAX.
       * Host values are written through theme.setFontSize; values above the
       * cap use the override layer.
       * @param delta - +1 or -1.
       */
      const step = (delta) => {
        const current = read();
        const next = Math.min(MAX, Math.max(MIN, current + delta));
        if (next === current) return;
        if (next > HOST_MAX) {
          extended = next;
          writeStoredExtended(next);
          try {
            if (hostSize() !== HOST_MAX) ctx.theme.setFontSize(ROLE, HOST_MAX);
          } catch (error) {
            console.error('[chat-font-zoom] setFontSize failed', error);
            return;
          }
          applyOverride(next);
          notify();
          return;
        }
        extended = null;
        writeStoredExtended(null);
        try {
          clearOverride();
          if (hostSize() !== next) ctx.theme.setFontSize(ROLE, next);
        } catch (error) {
          console.error('[chat-font-zoom] setFontSize failed', error);
          return;
        }
        notify();
      };

      return {
        getSnapshot: () => revision,
        subscribe(listener) {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        refresh: settle,
        initialize,
        read,
        step,
        dispose() {
          listeners.clear();
          clearOverride();
        },
      };
    }

    /**
     * Build one glyph pair: a capital A with a small − or + after it.
     * @param mark - the size mark after the A.
     * @returns the decorative glyph element.
     */
    function glyph(mark) {
      return h(
        'span',
        { className: 'dsh-cfz-glyph', 'aria-hidden': 'true' },
        h('span', { className: 'dsh-cfz-a' }, 'A'),
        h('span', { className: 'dsh-cfz-mark' }, mark),
      );
    }

    /**
     * Render the compact zoom control.
     * @param props - slot-composed props carrying the injected store and `t`.
     * @returns the control element tree.
     */
    function ZoomControl(props) {
      const store = props.store;
      const t = typeof props.t === 'function' ? props.t : (key) => key;
      React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
      const size = store.read();
      const hint = (label) => label + ' · ' + size + 'px';
      return h(
        'div',
        { className: 'dsh-cfz-root', role: 'group', 'aria-label': t('group') },
        h(
          'button',
          {
            type: 'button',
            className: 'dsh-cfz-btn',
            'aria-label': t('decrease'),
            title: hint(t('decrease')),
            disabled: size <= MIN,
            onClick: () => store.step(-1),
          },
          glyph('\u2212'),
        ),
        h('span', { className: 'dsh-cfz-value', 'aria-hidden': 'true' }, size),
        h(
          'button',
          {
            type: 'button',
            className: 'dsh-cfz-btn',
            'aria-label': t('increase'),
            title: hint(t('increase')),
            disabled: size >= MAX,
            onClick: () => store.step(1),
          },
          glyph('+'),
        ),
      );
    }

    /** Required Client services: slot registration, theme state, locale text. */
    const inject = ['slots', 'theme', 'locale'];

    /**
     * Client plugin body: register dictionaries and styles, keep the store in
     * sync with host-side theme changes, and mount the control.
     * @param ctx - client cordis context.
     */
    function apply(ctx) {
      ctx.effect(() => {
        const disposers = [
          ctx.locale.register(NS, 'en', DICTS.en),
          ctx.locale.register(NS, 'zh', DICTS.zh),
        ];
        return () => {
          for (const dispose of disposers) dispose();
        };
      }, 'chat-font-zoom-ad: dictionaries');

      ctx.effect(() => {
        const tag = document.createElement('style');
        tag.dataset.plugin = 'dsh-chat-font-zoom-ad';
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return () => {
          tag.remove();
        };
      }, 'chat-font-zoom-ad: styles');

      const store = createZoomStore(ctx);
      ctx.effect(() => {
        const offTheme = ctx.on('theme/change', () => store.refresh());
        const offLocale = ctx.locale.subscribe(() => store.refresh());
        return () => {
          offTheme();
          offLocale();
          store.dispose();
        };
      }, 'chat-font-zoom-ad: refresh');

      store.initialize();

      const t = ctx.locale.bind(NS);
      try {
        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.right',
              id: 'chat-font-zoom',
              order: 40,
              inject: () => ({ store, t }),
            },
            ZoomControl,
          ),
        );
      } catch (error) {
        console.error('[chat-font-zoom] control registration failed', error);
      }
    }

    return { inject, apply };
  },
});
