/**
 * Overlay tirai untuk transisi halaman Tier 1. Dianimasikan langsung oleh
 * pageTransition.ts (GSAP); CSS hanya menyediakan keadaan awal tersembunyi.
 * Dipasang sekali di root, di luar RouterProvider.
 */
export function PageTransitionOverlay() {
  return (
    <div id="page-transition" aria-hidden="true" className="pt-root">
      <div className="pt-curtain" />
    </div>
  )
}
