export type SwipeEnterDir = 'next' | 'prev'

let pendingEnter: SwipeEnterDir | null = null

export function setPendingSwipeEnter(dir: SwipeEnterDir) {
  pendingEnter = dir
}

export function takePendingSwipeEnter(): SwipeEnterDir | null {
  const dir = pendingEnter
  pendingEnter = null
  return dir
}
