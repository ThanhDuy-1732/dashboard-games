import { expect, test } from "vitest";
import { layoutMosaic, type Tile, type TileSize } from "../src/screens/mosaic.js";
import { gameTiles } from "../src/screens/Home.js";

/** Places tiles like `grid-auto-flow: row dense` and returns the rows. */
function place(tiles: Tile<string>[], columns: 6 | 4): string[][] {
  const rows: string[][] = [];
  for (const { game, size, fullOnPhone } of tiles) {
    const width = columns === 4 && fullOnPhone ? 4 : size === "small" ? 1 : 2;
    const height = size === "large" ? 2 : 1;
    search: for (let y = 0; ; y += 1) {
      for (let x = 0; x + width <= columns; x += 1) {
        const cells = Array.from({ length: width * height }, (_, i) => [y + Math.floor(i / width), x + (i % width)] as const);
        if (cells.some(([row, column]) => rows[row]?.[column])) continue;
        for (const [row, column] of cells) (rows[row] ??= [])[column] = game;
        break search;
      }
    }
  }
  return rows;
}

const current = Object.entries(gameTiles).map(([id, { size }]) => [id, size] as [string, TileSize]);

test.each<[string, (index: number) => TileSize]>([
  ["small", () => "small"],
  ["wide", () => "wide"],
  ["mixed", (index) => (["small", "wide", "large"] as const)[index % 3]!],
])("the mosaic stays a full rectangle as %s games are added", (_, size) => {
  for (let added = 0; added <= 24; added += 1) {
    const games = [...current, ...Array.from({ length: added }, (_, index) => [`new-${index}`, size(index)] as [string, TileSize])];
    const sizes = new Map(games);
    const tiles = layoutMosaic([...sizes.keys()], (id) => sizes.get(id)!);
    expect(new Set(tiles.map(({ game }) => game)).size).toBe(games.length);
    for (const columns of [6, 4] as const) {
      const holes = place(tiles, columns).flatMap((row, y) =>
        Array.from({ length: columns }, (_, x) => (row[x] ? null : `${y}:${x}`)).filter(Boolean));
      expect(holes, `${games.length} games on ${columns} columns`).toEqual([]);
    }
  }
});
