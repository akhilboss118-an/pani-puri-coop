/* Presentation-only companion for the original Pani Puri game.
   Gameplay, game-state, menu actions and co-op protocol remain in their original files. */
(function () {
  function init() {
    const screen = document.getElementById('start-screen');
    if (!screen) return;
    // Preserve the original art and add a subtle ink-screen texture over its shadows.
    // CSS-only treatment means the WebGL game remains unaffected and fast on phones.
    screen.setAttribute('data-redesign', 'cel-evening');
    const coopRoot = document.getElementById('coop-root');
    if (coopRoot) coopRoot.setAttribute('data-redesign', 'cel-evening');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();