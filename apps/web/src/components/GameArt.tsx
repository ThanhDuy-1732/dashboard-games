import "./game-art.css";

export type GameArtId = "ty-phu" | "caro" | "flower" | "kiln" | "dino" | "market";

export function GameArt({ game }: { game: GameArtId }) {
  return <span className={`game-art game-art-${game}`} aria-hidden="true" />;
}
