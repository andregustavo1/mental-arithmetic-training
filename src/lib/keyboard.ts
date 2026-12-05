/**
 * iOS only opens the on-screen keyboard when focus() runs inside a user gesture.
 * The answer field mounts a moment after the Start tap (after a state update), so
 * its own focus() would not bring the keyboard up. Calling primeKeyboard() inside
 * the tap handler focuses an off-screen numeric field right away; when the real
 * field focuses itself the keyboard is already up and simply moves to it.
 */
let primer: HTMLInputElement | null = null;

export function primeKeyboard() {
  if (typeof document === 'undefined') return;
  if (!primer) {
    primer = document.createElement('input');
    primer.type = 'text';
    primer.inputMode = 'numeric';
    primer.setAttribute('aria-hidden', 'true');
    primer.tabIndex = -1;
    primer.autocomplete = 'off';
    // font-size >= 16px keeps iOS from zooming; opacity 0 and off-screen keep it invisible
    primer.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none;';
    document.body.appendChild(primer);
  }
  primer.focus({ preventScroll: true });
}
