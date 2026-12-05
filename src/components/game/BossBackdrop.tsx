/**
 * Background for Boss Hunter: flat #151515 instead of the app's pure black.
 * Fixed behind the content and under the status bar.
 */
export function BossBackdrop() {
  return <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#151515]" />;
}
