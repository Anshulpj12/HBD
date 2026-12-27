/* ==========================================================================
   Dipti's Birthday Sanctuary — Bootstrap Entry Point
   Module: main.js (Builder E)
   Safe DOMContentLoaded boot with graceful guards & non-intrusive error log.
   ========================================================================== */
(function (root) {
  'use strict';

  function boot() {
    var DW = root.DiptiWorld;
    if (!DW) {
      if (root.console && root.console.error) {
        root.console.error('[DiptiWorld] Namespace failed to initialize.');
      }
      return;
    }

    var worldCanvas = document.getElementById('world-canvas');
    var parachuteCanvas = document.getElementById('parachute-canvas');
    if (!worldCanvas || !parachuteCanvas) {
      if (root.console && root.console.warn) {
        root.console.warn('[DiptiWorld] Missing stage canvas element(s); continuing gracefully.');
      }
    }

    // Non-crashing global diagnostics for offline debugging
    root.addEventListener('error', function (ev) {
      if (root.console && root.console.warn) {
        root.console.warn('[DiptiWorld] Runtime note:', ev.message || ev.error);
      }
    });
    root.addEventListener('unhandledrejection', function (ev) {
      if (root.console && root.console.warn) {
        root.console.warn('[DiptiWorld] Async note:', ev.reason);
      }
    });

    if (DW.FSM && typeof DW.FSM.start === 'function') {
      try {
        DW.FSM.start();
      } catch (err) {
        if (root.console && root.console.error) {
          root.console.error('[DiptiWorld] Failed to start FSM:', err);
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
