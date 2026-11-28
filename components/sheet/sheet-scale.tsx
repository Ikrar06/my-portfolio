/**
 * A scale down the edge of the sheet with a marker that steps along it as the
 * page is read. It is decoration, shown only where there is room beside the
 * sheet and the browser can tie the marker to scrolling (styles/globals.css,
 * "Scroll-driven motion"); everywhere else it is not displayed at all.
 */
export function SheetScale() {
  return (
    <div data-sheet-scale aria-hidden="true" className="sheet-scale">
      <span data-marker />
    </div>
  )
}
