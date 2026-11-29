/**
 * Garment measurements in inches, per size. Used by the product page's
 * "Size Guide" and to pre-fill measurements on "Customize Your Own Saree".
 */
export const CHART_SIZES = ["S", "M", "L", "XL", "XXL"] as const
export type ChartSize = (typeof CHART_SIZES)[number]

export const SIZE_CHART: { label: "Chest" | "Shoulder" | "Length"; values: number[] }[] = [
  { label: "Chest", values: [38, 40, 42, 44, 46] },
  { label: "Shoulder", values: [17.5, 18, 18.5, 19, 19.5] },
  { label: "Length", values: [28, 29, 30, 31, 32] },
]

/** e.g. measurementsFor("M") → { Chest: 40, Shoulder: 18, Length: 29 } */
export function measurementsFor(size: ChartSize): Record<string, number> {
  const i = CHART_SIZES.indexOf(size)
  return Object.fromEntries(SIZE_CHART.map((row) => [row.label, row.values[i]]))
}
