import "./game-art.css";
import type { PuzzleGameId } from "../puzzles/catalog.js";

export type GameArtId = "ty-phu" | "caro" | "flower" | "kiln" | "dino" | "market" | "delivery" | "football" | "tohe" | "wedding" | "flight" | "zephyr" | "spark" | "gloam" | "wick" | "glasswing" | "kart" | "attic" | "wickwold" | PuzzleGameId;

export function GameArt({ game }: { game: GameArtId }) {
  return <span className={`game-art game-art-${game}`} aria-hidden="true" />;
}
