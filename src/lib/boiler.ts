const BOILER_PRODUCT_IDS = new Set([6, 7, 8])

export function isBoilerDevice(productId: number | undefined): boolean {
  if (productId === undefined) {
    return false
  }
  return BOILER_PRODUCT_IDS.has(productId)
}