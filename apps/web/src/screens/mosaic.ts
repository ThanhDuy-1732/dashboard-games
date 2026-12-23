export type TileSize = "large" | "wide" | "small";
export type Tile<T> = { game: T; size: TileSize; fullOnPhone: boolean };

/** Area in lanes: a lane is two grid columns, so two small tiles share one. */
const lanes = { large: 2, wide: 1, small: 0.5 } as const;

/**
 * Orders and resizes tiles so a dense CSS grid ends in a complete rectangle,
 * both on the 6-column (3-lane) and the 4-column (2-lane, phone) grid.
 */
export function layoutMosaic<T>(games: T[], preferredSize: (game: T) => TileSize): Tile<T>[] {
  const tiles: Tile<T>[] = games.map((game) => ({ game, size: preferredSize(game), fullOnPhone: false }));

  const smalls = tiles.filter((tile) => tile.size === "small");
  if (smalls.length % 2) smalls[smalls.length - 1]!.size = "wide";

  // The first wide tile stays wide: it is the one that can fill a phone row.
  const wides = tiles.filter((tile) => tile.size === "wide");
  const area = tiles.reduce((sum, tile) => sum + lanes[tile.size], 0);
  for (const tile of wides.slice(1, 1 + ((3 - (area % 3)) % 3))) tile.size = "large";
  const finalArea = tiles.reduce((sum, tile) => sum + lanes[tile.size], 0);
  if (finalArea % 2 && wides[0]) wides[0].fullOnPhone = true;

  // Small tiles go in pairs, otherwise a wide tile could land between two lanes.
  const ordered: Tile<T>[] = [];
  let waiting: number | null = null;
  for (const tile of tiles) {
    if (tile.size !== "small") ordered.push(tile);
    else if (waiting === null) waiting = ordered.push(tile);
    else {
      ordered.splice(waiting, 0, tile);
      waiting = null;
    }
  }

  // A large tile near the end would stick out below the rest, so it moves up.
  for (let moves = 0; moves < ordered.length; moves += 1) {
    const last = ordered.map((tile) => tile.size).lastIndexOf("large");
    const after = ordered.slice(last + 1).reduce((sum, tile) => sum + lanes[tile.size], 0);
    if (last < 0 || after >= 2) break;
    ordered.unshift(...ordered.splice(last, 1));
  }
  return ordered;
}
