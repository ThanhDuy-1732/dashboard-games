import { useEffect, useState } from "react";
import { GameArt } from "../components/GameArt.js";
import { Icon } from "../components/Icon.js";
import type { SavedGame } from "../storage/save-schema.js";
import { Flower } from "../flower/Flower.js";
import { puzzleGameIds, puzzleGames, type PuzzleGameId } from "../puzzles/catalog.js";

const GAME_ROTATION_MS = 5000;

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
  onPuzzle,
  onCaro,
  onResumeCaro,
  onRules,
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
  onRestored: (game: "spark" | "gloam" | "wick" | "glasswing") => void;
  onMarket: () => void;
  onDelivery: () => void;
  onPuzzle?: (game: PuzzleGameId) => void;
  onCaro: () => void;
  onResumeCaro?: () => void;
  onRules: () => void;
  saved?: SavedGame | null;
  onResume?: () => void;
  busy?: boolean;
}) {
  const puzzles = onPuzzle ? puzzleGameIds.map((id) => ({ id, ...puzzleGames[id], play: () => onPuzzle(id) })) : [];
  const restored = [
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
    { id: "delivery", title: "Giao Hàng Phố Đèn", genre: "Lái xe 3D", description: "Lái xe máy giao hàng qua khu phố và thắp sáng đèn lồng sau mỗi đơn.", play: onDelivery },
    { id: "flight", title: "Phiêu Lưu Đảo Đèn", genre: "Bay khám phá", description: "Lái máy bay qua vòng sáng, thu thập đèn và hạ cánh an toàn.", play: onFlight },
    { id: "zephyr", title: "Bưu Điện Trên Không", genre: "Bay đưa thư", description: "Vượt thung lũng, giông bão và đêm cực quang để giao thư an toàn.", play: onZephyr },
    ...restored,
    ...puzzles,
  ] as const;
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
    <section className="screen">
      <div className="page-heading">
        <div>
          <p className="welcome">Chào bạn, hôm nay chơi gì?</p>
          <h1>
            Niềm vui ở ngay đây<span>.</span>
          </h1>
        </div>
      </div>
      {saved && (
        <section className="resume-card">
          <span className="tip-icon">
            <Icon name="dice" />
          </span>
          <div>
            <h2>
              {saved.state.phase === "finished"
                ? "Ván đấu gần nhất"
                : "Tiếp tục cuộc vui"}
            </h2>
            <p>
              {saved.state.players.find((p) => p.id === saved.humanId)?.name} ·{" "}
              {saved.state.players.length} người · Lượt{" "}
              {saved.state.turn.number}
            </p>
          </div>
          <button
            className="button secondary"
            disabled={busy}
            onClick={onResume}
          >
            {saved.state.phase === "finished" ? "Xem kết quả" : "Tiếp tục ván"}
            <Icon name="arrow" />
          </button>
        </section>
      )}
      <section
        className="hero"
        aria-labelledby="home-games-title"
        onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <div className="hero-header">
          <h2 id="home-games-title">Chọn trò để chơi</h2>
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
        <div className={`hero-picker${puzzles.length ? " hero-picker-expanded" : ""}`} role="group" aria-label="Chuyển đến trò chơi">
          {games.map(({ id, title }, index) => (
            <button
              key={id}
              type="button"
              className={`hero-choice hero-theme-${id}`}
              aria-label={`Xem ${title}`}
              aria-current={index === activeGame ? "true" : undefined}
              onClick={() => setActiveGame(index)}
            >
              <GameArt game={id} />
              <span className="hero-choice-title">{title}</span>
              {index === activeGame && rotating && (
                <span
                  className="hero-choice-progress"
                  style={{ animationDuration: `${GAME_ROTATION_MS}ms` }}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
      </section>
      <div className="section-title">
        <h2>Ghé bàn chơi</h2>
      </div>
      <article className="game-card">
        <div className="game-cover" aria-hidden="true">
          <Icon name="dice" />
        </div>
        <div className="game-description">
          <div className="tags">
            <span className="tag green">Chiến thuật</span>
            <span className="tag">Luật truyền thống</span>
          </div>
          <h3>Cờ tỷ phú</h3>
          <p>
            Một chút may mắn. Một chút tính toán.
            <br />
            Cả một thành phố để bạn chinh phục.
          </p>
          <div className="game-modes">
            <span>
              <Icon name="bot" />
              Đấu máy offline
            </span>
            <span>
              <Icon name="users" />
              1–5 đối thủ máy
            </span>
          </div>
        </div>
        <button className="button secondary" onClick={onPlay}>
          Chơi Cờ tỷ phú <Icon name="arrow" />
        </button>
      </article>
      <article className="game-card caro-home-card">
        <div className="game-cover caro-cover" aria-hidden="true">
          <div data-mark="X">X</div>
          <div />
          <div data-mark="O">O</div>
          <div />
          <div data-mark="X">X</div>
          <div data-mark="O">O</div>
          <div />
          <div />
          <div data-mark="X">X</div>
        </div>
        <div className="game-description">
          <h3>Cờ Caro</h3>
          <p>Xếp đúng năm quân liên tiếp trên bàn 15 × 15.</p>
          <div className="game-modes">
            <span>
              <Icon name="users" /> Hai người
            </span>
            <span>
              <Icon name="bot" /> Có thể đấu máy
            </span>
          </div>
        </div>
        <div className="caro-home-actions">
          <button className="button secondary" onClick={onCaro}>
            Chơi Cờ Caro <Icon name="arrow" />
          </button>
          {onResumeCaro && (
            <button className="text-button" onClick={onResumeCaro}>
              Mở ván Caro đã lưu
            </button>
          )}
        </div>
      </article>
      <article className="game-card">
        <div className="game-cover kiln-cover" aria-hidden="true"><span className="kiln-vase" /></div>
        <div className="game-description">
          <h3>Lò Gốm</h3>
          <p>Xếp khối, canh lửa và lấy gốm đúng lúc trong ba màn chơi offline.</p>
        </div>
        <button className="button secondary" onClick={onKiln}>Chơi Lò Gốm<Icon name="arrow" /></button>
      </article>
      <article className="game-card">
        <div className="game-cover" aria-hidden="true">🦖</div>
        <div className="game-description">
          <div className="tags">
            <span className="tag green">Chạy vô tận 3D</span>
            <span className="tag">Chơi offline</span>
          </div>
          <h3>Thằn Lằn Núi Lửa</h3>
          <p>Nhảy qua khe dung nham và đá lăn với hai góc nhìn.</p>
        </div>
        <button className="button secondary" onClick={onDino}>
          Chơi Thằn Lằn Núi Lửa <Icon name="arrow" />
        </button>
      </article>
      <article className="game-card flower-home-card">
        <div className="game-cover flower-cover" aria-hidden="true"><Flower color={0} /><Flower color={1} /><Flower color={3} /></div>
        <div className="game-description">
          <div className="tags"><span className="tag green">Ghép 3 hoa</span><span className="tag">Chơi offline</span></div>
          <h3>Vườn Hoa</h3>
          <p>Kéo đổi chỗ, ghép ba hoa cùng màu.<br />Chơi một ván nhanh hoặc khám phá 12 khu vườn.</p>
        </div>
        <button className="button secondary" onClick={onFlower}>Chơi Vườn Hoa<Icon name="arrow" /></button>
      </article>
      <article className="game-card hero-theme-flight">
        <div className="game-cover puzzle-cover"><GameArt game="flight" /></div>
        <div className="game-description">
          <div className="tags"><span className="tag green">Bay khám phá</span><span className="tag">Chơi offline</span></div>
          <h3>Phiêu Lưu Đảo Đèn</h3>
          <p>Bay qua ba hành trình, nhặt đèn và hạ cánh an toàn.</p>
        </div>
        <button className="button secondary" onClick={onFlight}>Chơi Phiêu Lưu Đảo Đèn<Icon name="arrow" /></button>
      </article>
      <article className="game-card hero-theme-zephyr">
        <div className="game-cover puzzle-cover"><GameArt game="zephyr" /></div>
        <div className="game-description">
          <div className="tags"><span className="tag green">Bay đưa thư</span><span className="tag">Chơi offline</span></div>
          <h3>Bưu Điện Trên Không</h3>
          <p>Bay qua ba vùng trời, vượt bão và hạ cánh chính xác.</p>
        </div>
        <button className="button secondary" onClick={onZephyr}>Chơi Bưu Điện Trên Không<Icon name="arrow" /></button>
      </article>
      {restored.map(({ id, title, genre, description, play }) => (
        <article className={`game-card hero-theme-${id}`} key={id}>
          <div className="game-cover puzzle-cover"><GameArt game={id} /></div>
          <div className="game-description">
            <div className="tags"><span className="tag green">{genre}</span><span className="tag">Chơi offline</span></div>
            <h3>{title}</h3><p>{description}</p>
          </div>
          <button className="button secondary" onClick={play}>Chơi {title}<Icon name="arrow" /></button>
        </article>
      ))}
      {puzzles.map(({ id, title, description, play }) => (
        <article className={`game-card hero-theme-${id}`} key={id}>
          <div className="game-cover puzzle-cover"><GameArt game={id} /></div>
          <div className="game-description">
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          <button className="button secondary" onClick={play}>Chơi {title}<Icon name="arrow" /></button>
        </article>
      ))}
      <div className="home-bottom">
        <div className="start-tip">
          <span className="tip-icon">
            <Icon name="users" />
          </span>
          <div>
            <h3>Cuộc vui có đủ mặt</h3>
            <p>Chọn quân cờ yêu thích và cùng chinh phục thành phố.</p>
          </div>
        </div>
        <button className="text-button" onClick={onRules}>
          Chưa biết chơi? Xem luật <Icon name="book" />
        </button>
      </div>
    </section>
  );
}
