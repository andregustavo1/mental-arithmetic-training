/**
 * Background for Boss Hunter: flat #1A1A1A instead of the app's pure black.
 * Fixed behind the content and under the status bar.
 */
export function BossBackdrop() {
  return <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#1A1A1A]" />;
}
