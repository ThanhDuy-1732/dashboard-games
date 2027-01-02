import "./home.css";
import { useEffect, useState } from "react";
import { GameArt, type GameArtId } from "../components/GameArt.js";
import { Icon } from "../components/Icon.js";
import type { SavedGame } from "../storage/save-schema.js";
import { layoutMosaic, type TileSize } from "./mosaic.js";
import { puzzleGameIds, puzzleGames, type PuzzleGameId } from "../puzzles/catalog.js";

const GAME_ROTATION_MS = 5000;

/** Order and size of the mosaic. A new game only needs a line here; layoutMosaic closes the gaps. */
export const gameTiles: Record<GameArtId, { size: TileSize; photo?: true }> = {
  attic: { size: "wide", photo: true },
  wickwold: { size: "large", photo: true },
  kart: { size: "large", photo: true },
  football: { size: "large", photo: true },
  tohe: { size: "wide", photo: true },
  wedding: { size: "wide", photo: true },
  delivery: { size: "wide", photo: true },
  zephyr: { size: "large", photo: true },
  caro: { size: "small" },
  flower: { size: "small" },
  "ty-phu": { size: "large" },
  glasswing: { size: "wide", photo: true },
  kiln: { size: "small" },
  dino: { size: "small" },
  gloam: { size: "wide", photo: true },
  spark: { size: "wide", photo: true },
  market: { size: "small" },
  shadow: { size: "small" },
  wick: { size: "large", photo: true },
  fold: { size: "small" },
  tape: { size: "small" },
  flight: { size: "wide", photo: true },
};
const tileOrder = Object.keys(gameTiles);

export function Home({
  onPlay,
  onFlower,
  onKiln,
  onDino,
  onFlight,
  onZephyr,
  onRestored,
  onMarket,
  onDelivery,
  onFootball,
  onTohe,
  onWedding,
  onPuzzle,
  onCaro,
  onResumeCaro,
  saved = null,
  onResume,
  busy = false,
}: {
  onPlay: () => void;
  onFlower: () => void;
  onKiln: () => void;
  onDino: () => void;
  onFlight: () => void;
  onZephyr: () => void;
  onRestored: (game: "spark" | "gloam" | "wick" | "glasswing" | "kart" | "attic" | "wickwold") => void;
  onMarket: () => void;
  onDelivery: () => void;
  onFootball: () => void;
  onTohe: () => void;
  onWedding: () => void;
  onPuzzle?: (game: PuzzleGameId) => void;
  onCaro: () => void;
  onResumeCaro?: () => void;
  saved?: SavedGame | null;
  onResume?: () => void;
  busy?: boolean;
}) {
  const puzzles = onPuzzle ? puzzleGameIds.map((id) => ({
    id,
    ...puzzleGames[id],
    play: () => onPuzzle(id),
  })) : [];
  const restored = [
    { id: "attic", title: "Tìm Đồ Vật", genre: "Quan sát", description: "Tìm đồ vật theo hình hoặc theo danh mục qua 8 màn xếp chồng.", play: () => onRestored("attic") },
    { id: "wickwold", title: "Người Thắp Đèn", genre: "Phiêu lưu thế giới mở", description: "Đi, leo, lượn và chèo thuyền khắp Xứ Đèn để thắp năm tháp gọi bình minh.", play: () => onRestored("wickwold") },
    { id: "kart", title: "Đua Xe Thủy Triều", genre: "Đua kart", description: "Trượt qua khúc cua, nhặt vật phẩm và về đích trước năm tay đua đáy biển.", play: () => onRestored("kart") },
    { id: "gloam", title: "Vịnh Câu Cá", genre: "Câu cá", description: "Câu cá, bán cá và nâng cấp bộ đồ câu qua từng ngày.", play: () => onRestored("gloam") },
    { id: "spark", title: "Võ Đài Bến Đèn", genre: "Đối kháng", description: "Đấu máy hoặc so tài cùng bạn với combo và tuyệt chiêu.", play: () => onRestored("spark") },
    { id: "wick", title: "Hành Trình Cứu Sao", genre: "Khám phá vũ trụ", description: "Du hành, khai quật tàn lửa và hồi sinh ngôi sao đang tắt.", play: () => onRestored("wick") },
    { id: "glasswing", title: "Bí Ẩn Nhà Kính", genre: "Giải đố thoát phòng", description: "Khám phá nhà kính lúc nửa đêm, giải ba ổ khóa và thoát ra trước khi trăng lặn.", play: () => onRestored("glasswing") },
  ] as const;
  const games = [
    {
      id: "ty-phu",
      title: "Cờ tỷ phú",
      genre: "Chiến thuật",
      description: "Tung xúc xắc, mua đất và xây dựng thành phố của riêng bạn.",
      play: onPlay,
    },
    {
      id: "caro",
      title: "Cờ Caro",
      genre: "Đấu cờ",
      description: "Xếp đúng năm quân liên tiếp trên bàn cờ 15 × 15.",
      play: onCaro,
    },
    {
      id: "flower",
      title: "Vườn Hoa",
      genre: "Ghép 3 hoa",
      description: "Đổi chỗ các bông hoa để ghép ba bông cùng màu.",
      play: onFlower,
    },
    {
      id: "kiln",
      title: "Lò Gốm",
      genre: "Xếp khối",
      description: "Xếp khối, canh lửa và lấy gốm đúng lúc.",
      play: onKiln,
    },
    {
      id: "dino",
      title: "Thằn Lằn Núi Lửa",
      genre: "Chạy 3D",
      description: "Nhảy qua khe dung nham và né đá lăn trên đường chạy.",
      play: onDino,
    },
    {
      id: "market",
      title: "Chợ Nổi Cuối Ngày",
      genre: "Giải đố đường ghe",
      description: "Canh con nước và chèo ghe giao hàng trước khi chợ tàn.",
      play: onMarket,
    },
    { id: "football", title: "Sân Bóng Đèn Lồng", genre: "Bóng đá 3D", description: "Chuyền bóng thắp đèn lồng rồi tung cú sút trong trận 5 đấu 5.", play: onFootball },
    { id: "delivery", title: "Giao Hàng Phố Đèn", genre: "Lái xe 3D", description: "Lái xe máy giao hàng qua khu phố và thắp sáng đèn lồng sau mỗi đơn.", play: onDelivery },
    { id: "tohe", title: "Võ Đài Tò He", genre: "Đối kháng", description: "Sáu đấu sĩ tò he so tài trên mâm gỗ. Bắt bài đối thủ để tung tuyệt chiêu.", play: onTohe },
    { id: "wedding", title: "Đám Cưới Chuột", genre: "Xây bộ bài", description: "Rước dâu qua mặt lũ mèo. Đánh lá đang bị rình để cứu, hoặc cống lễ cho mèo no.", play: onWedding },
    { id: "flight", title: "Phiêu Lưu Đảo Đèn", genre: "Bay khám phá", description: "Lái máy bay qua vòng sáng, thu thập đèn và hạ cánh an toàn.", play: onFlight },
    { id: "zephyr", title: "Bưu Điện Trên Không", genre: "Bay đưa thư", description: "Vượt thung lũng, giông bão và đêm cực quang để giao thư an toàn.", play: onZephyr },
    ...restored,
    ...puzzles,
  ] as const;
  const tiles = layoutMosaic(
    [...games].sort((a, b) => tileOrder.indexOf(a.id) - tileOrder.indexOf(b.id)),
    ({ id }) => gameTiles[id].size,
  );
  const [activeGame, setActiveGame] = useState(0);
  const [paused, setPaused] = useState(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  );
  const [focused, setFocused] = useState(false);
  const rotating = !paused && !focused;
  const gameCount = games.length;
  const game = games[activeGame]!;

  useEffect(() => {
    if (!rotating) return;

    const timer = window.setTimeout(() => {
      setActiveGame((current) => (current + 1) % gameCount);
    }, GAME_ROTATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeGame, gameCount, rotating]);

  function moveGame(step: number) {
    setActiveGame((current) => (current + step + gameCount) % gameCount);
  }

  return (
    <section className="screen home">
      <section
        className="hero"
        aria-labelledby="home-games-title"
        onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <div className="hero-header">
          <h1 id="home-games-title">Chọn trò để chơi</h1>
          <div className="hero-controls">
            <button
              type="button"
              className="hero-control"
              title={paused ? "Bật tự động chuyển trò" : "Tạm dừng tự động chuyển trò"}
              aria-label={paused ? "Bật tự động chuyển trò" : "Tạm dừng tự động chuyển trò"}
              onClick={() => setPaused((current) => !current)}
            >
              <span className={paused ? "hero-play-icon" : "hero-pause-icon"} aria-hidden="true" />
            </button>
            <button type="button" className="hero-control" aria-label="Trò trước" onClick={() => moveGame(-1)}>
              <Icon name="back" />
            </button>
            <button type="button" className="hero-control" aria-label="Trò tiếp theo" onClick={() => moveGame(1)}>
              <Icon name="arrow" />
            </button>
          </div>
        </div>
        <div className="hero-viewport" aria-live={rotating ? "off" : "polite"}>
          <button
            type="button"
            className={`hero-game hero-theme-${game.id}`}
            aria-label={game.title}
            onClick={game.play}
          >
            <span className="hero-game-art" aria-hidden="true">
              <GameArt key={game.id} game={game.id} />
            </span>
            <span key={game.id} className="hero-game-copy">
              <span className="hero-game-genre">{game.genre}</span>
              <span className="hero-game-title">{game.title}</span>
              <span className="hero-game-description">{game.description}</span>
              <span className="hero-game-cta" aria-hidden="true">Chơi ngay <Icon name="arrow" /></span>
            </span>
          </button>
        </div>
      </section>
      {(saved || onResumeCaro) && (
        <section className="resume-list" aria-label="Ván đang chơi">
          {saved && (
            <div className="resume-card hero-theme-ty-phu">
              <GameArt game="ty-phu" />
              <div>
                <h2>{saved.state.phase === "finished" ? "Ván đấu gần nhất" : "Tiếp tục cuộc vui"}</h2>
                <p>
                  {saved.state.players.find((p) => p.id === saved.humanId)?.name} ·{" "}
                  {saved.state.players.length} người · Lượt {saved.state.turn.number}
                </p>
              </div>
              <button className="button secondary" disabled={busy} onClick={onResume}>
                {saved.state.phase === "finished" ? "Xem kết quả" : "Tiếp tục ván"}
                <Icon name="arrow" />
              </button>
            </div>
          )}
          {onResumeCaro && (
            <div className="resume-card hero-theme-caro">
              <GameArt game="caro" />
              <div>
                <h2>Cờ Caro</h2>
                <p>Ván của bạn vẫn còn trên máy này</p>
              </div>
              <button className="button secondary" aria-label="Mở ván Caro đã lưu" onClick={onResumeCaro}>
                Mở ván
                <Icon name="arrow" />
              </button>
            </div>
          )}
        </section>
      )}
      <section className="mosaic-section" aria-labelledby="all-games-title">
        <h2 id="all-games-title">Tất cả trò chơi</h2>
        <div className="mosaic">
          {tiles.map(({ game: { id, title, genre, play }, size, fullOnPhone }) => (
            <button
              key={id}
              type="button"
              className={`piece piece-${size} hero-theme-${id}${gameTiles[id].photo ? " piece-photo" : ""}${fullOnPhone ? " piece-phone-full" : ""}`}
              aria-label={`Chơi ${title}`}
              onClick={play}
            >
              <GameArt game={id} />
              <span className="piece-label">
                <span className="piece-title">{title}</span>
                {size !== "small" && <span className="piece-genre">{genre}</span>}
              </span>
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
