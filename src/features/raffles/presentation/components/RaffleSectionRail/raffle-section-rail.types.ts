export interface IRaffleRailSection<K extends string> {
  id: K
  label: string
  /** Label of the tab under 768 px, where the sections share one row. */
  short?: string
}
