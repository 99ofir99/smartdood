/** Air between the outgoing and incoming pane mid-swipe. */
export const TAB_SWIPE_GAP_PX = 16

export function tabSwipeTravel(viewportWidth: number): number {
  return Math.max(viewportWidth, 320) + TAB_SWIPE_GAP_PX
}
