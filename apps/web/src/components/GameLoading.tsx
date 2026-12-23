/** Shown while a game's code loads. Fills the screen, or its container when `inline`. */
export function GameLoading({ title, inline = false }: { title: string; inline?: boolean }) {
  return (
    <div className="game-loading" data-inline={inline} role="status">
      <svg className="game-loading-lantern" viewBox="0 0 80 112" aria-hidden="true">
        <path d="M40 0v16M40 84v10" stroke="#8a5a2b" strokeWidth="3" />
        <path d="M34 94h12l3 18H31z" fill="#d9952f" />
        <ellipse cx="40" cy="50" rx="36" ry="30" fill="#c8402c" />
        <ellipse className="game-loading-glow" cx="40" cy="50" rx="21" ry="28" fill="#ffc94d" />
        <path d="M40 20v60M25 23c-9 16-9 38 0 54M55 23c9 16 9 38 0 54" fill="none" stroke="#8e2a1c" strokeWidth="2" />
        <path d="M26 15h28v9H26zM26 76h28v9H26z" fill="#d9952f" />
      </svg>
      <p>Đang mở {title}…</p>
    </div>
  );
}
