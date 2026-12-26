import type { CSSProperties, ReactNode } from "react";
import type { CardId, CatId } from "./data.js";

/** Hình vẽ kiểu tranh khắc: nét đen dày, mảng màu phẳng, đỏ son, vàng hòe, xanh chàm. */
const INK = "#2b1a14";
const PAPER = "#fdf3dc";
const RED = "#c0392b";
const GOLD = "#e3a72f";
const BLUE = "#2f5d7c";
const FUR = "#cdb48e";

// styles.css đặt cỡ và nét cho mọi svg; chỉ style tại chỗ mới thắng được.
const line: CSSProperties = { height: "auto", fill: "none", stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };

function Print({ children, className, box = "0 0 100 100" }: { children: ReactNode; className?: string; box?: string }) {
  return (
    <svg className={className} viewBox={box} aria-hidden="true" focusable="false" style={line}>
      {children}
    </svg>
  );
}

const coats: Record<CatId, { fur: string; mark: string; eye: string }> = {
  con: { fur: "#f3cf8e", mark: "#d98b3a", eye: GOLD },
  muop: { fur: "#b9a27c", mark: "#5d4a35", eye: "#d8c04a" },
  khoang: { fur: PAPER, mark: "#4a3a33", eye: BLUE },
  mun: { fur: "#46393a", mark: "#2b1f22", eye: GOLD },
  tamthe: { fur: PAPER, mark: "#d97a34", eye: "#7d9a3c" },
  van: { fur: "#e0913c", mark: "#7c3517", eye: "#f1dd6b" },
  gia: { fur: "#a9a7a5", mark: "#66605f", eye: RED },
};

function CatMarks({ id, mark }: { id: CatId; mark: string }) {
  const stripes = <path d="M50 20v13M40 22l3 10M60 22l-3 10M15 56l11 3M16 66l10-1M85 56l-11 3M84 66l-10-1" stroke={mark} strokeWidth={5} />;
  switch (id) {
    case "muop": case "van": return stripes;
    case "khoang": return <path d="M50 18c-22 0-35 14-35 34 12 4 24 0 28-9 3-8 5-15 7-25Z" fill={mark} stroke="none" />;
    case "tamthe": return (
      <g stroke="none">
        <path d="M50 18c-22 0-35 14-35 32 14 4 24-3 27-11 3-7 5-12 8-21Z" fill={mark} />
        <path d="M56 18c18 1 29 15 29 33-12 1-19-4-22-12-3-7-4-13-7-21Z" fill="#4a3a33" />
      </g>
    );
    case "mun": return <path d="M44 24l6 8 6-8" stroke="#8a7672" />;
    case "gia": return (
      <>
        <path d="M32 40l12 4M68 40l-12 4M40 27h20M43 33h14" stroke={mark} strokeWidth={4} />
        <path d="M40 78q10 22 20 0" fill={PAPER} />
      </>
    );
    default: return <path d="M44 22l6 9 6-9" fill={mark} stroke="none" />;
  }
}

export function CatArt({ id, gone = false }: { id: CatId; gone?: boolean }) {
  const { fur, mark, eye } = coats[id];
  const whisker = id === "mun" ? "#d9c3a5" : INK;
  return (
    <Print className="wedding-cat-art">
      <path d="M17 44 14 10l24 12M83 44l3-34-24 12" fill={fur} />
      <path d="M20 32l-1-14 11 7M80 32l1-14-11 7" fill="#e2917d" strokeWidth={2} />
      <path d="M50 17c-24 0-37 15-37 36 0 20 16 33 37 33s37-13 37-33c0-21-13-36-37-36Z" fill={fur} />
      <CatMarks id={id} mark={mark} />
      {gone ? <path d="M25 53q8 7 16 0M59 53q8 7 16 0" stroke={whisker} strokeWidth={4} /> : (
        <>
          <path d="M23 53q10-12 20 0-10 10-20 0ZM57 53q10-12 20 0-10 10-20 0Z" fill={eye} />
          <path d="M33 48v10M67 48v10" stroke={INK} strokeWidth={5} />
        </>
      )}
      <path d="M45 64h10l-5 6Z" fill={RED} strokeWidth={2} />
      <path d="M50 70q-7 9-13 2M50 70q7 9 13 2" stroke={whisker} />
      <path d="M31 66 8 62M31 71 9 74M69 66l23-4M69 71l22 3" stroke={whisker} strokeWidth={2} />
      {!gone && <path d="M20 97c0-12 18-12 18 0M62 97c0-12 18-12 18 0" fill={fur} />}
    </Print>
  );
}

/** Chuột đứng nhìn sang phải; mỗi lá cầm một món. */
function Mouse({ coat, children, small }: { coat: string; children?: ReactNode; small?: boolean }) {
  return (
    <Print className="wedding-card-art">
      <g transform={small ? "translate(20 34) scale(.66)" : undefined}>
        <path d="M27 82C10 84 5 70 12 60" />
        <path d="M24 90c-3-26 4-42 19-42s21 16 20 42Z" fill={coat} />
        <path d="M31 90v5M54 90v5" strokeWidth={5} />
        <circle cx="29" cy="24" r="10" fill={FUR} /><circle cx="29" cy="24" r="4.500" fill="#e2917d" stroke="none" />
        <path d="M27 40c0-14 10-19 20-18 13 1 20 11 28 17-7 9-18 14-28 14-12 0-20-4-20-13Z" fill={FUR} />
        <circle cx="46" cy="22" r="10" fill={FUR} /><circle cx="46" cy="22" r="4.500" fill="#e2917d" stroke="none" />
        <circle cx="55" cy="36" r="2.500" fill={INK} stroke="none" />
        <circle cx="75" cy="39" r="3" fill={RED} strokeWidth={2} />
        <path d="M63 44l12 5M62 47l9 8" strokeWidth={1.500} />
        <path d="M32 62h22" stroke={GOLD} strokeWidth={4} />
      </g>
      {children}
    </Print>
  );
}

function picture(id: CardId): ReactNode {
  switch (id) {
    case "ken": return <Mouse coat={RED}><path d="M52 66 74 54l18-8v24L74 62Z" fill={GOLD} /></Mouse>;
    case "long": return <Mouse coat={BLUE}><path d="M78 92V22" strokeWidth={4} /><path d="M56 24q22-26 42 0Z" fill={RED} /><path d="M60 24v7M70 24v7M86 24v7M95 24v7" stroke={GOLD} /></Mouse>;
    case "trong": return <Mouse coat={GOLD}><ellipse cx="76" cy="66" rx="19" ry="7" fill={PAPER} /><path d="M57 66v18c4 9 34 9 38 0V66" fill={RED} /><path d="M54 64l18-12M58 70l24-14" strokeWidth={4} /></Mouse>;
    case "co": return <Mouse coat={BLUE}><path d="M66 92V10" strokeWidth={4} /><path d="M66 11l30 13-30 14Z" fill={RED} /><circle cx="76" cy="24" r="4" fill={GOLD} /></Mouse>;
    case "phao": return <Mouse coat={RED}><path d="M74 26v52" /><path d="M68 34h12v9H68ZM68 48h12v9H68ZM68 62h12v9H68Z" fill={RED} /><path d="M74 78l-9 12 8-3 4 9 3-9 10 2-7-10Z" fill={GOLD} /></Mouse>;
    case "mo": return <Mouse coat={GOLD}><path d="M60 72c0-20 34-20 34 0 0 14-34 14-34 0Z" fill="#a8652f" /><path d="M66 73h22" strokeWidth={5} /><path d="M58 60l18-10" strokeWidth={4} /><circle cx="78" cy="49" r="4" fill={RED} /></Mouse>;
    case "khieng": return <Mouse coat={BLUE}><path d="M42 58h55" stroke="#a8652f" strokeWidth={6} /><path d="M70 60h24v24H70Z" fill={RED} /><path d="M66 60q16-22 32 0Z" fill={GOLD} /></Mouse>;
    case "denlong": return <Mouse coat={RED}><path d="M54 62 78 34v10" /><path d="M66 58c0-18 24-18 24 0s-24 18-24 0Z" fill={GOLD} /><path d="M73 46v24M83 46v24" strokeWidth={2} /><path d="M78 72v14" stroke={RED} strokeWidth={5} /></Mouse>;
    case "bamoi": return <Mouse coat="#7a4a63"><path d="M23 34Q36 6 60 24" stroke={INK} strokeWidth={9} /><path d="M60 82c0-26 34-26 34 0Z" fill={GOLD} /><path d="M77 82V63M69 82l-4-14M85 82l4-14" strokeWidth={2} /></Mouse>;
    case "nhat": return <Mouse coat={GOLD} small><path d="M68 30l4 10 11 1-8 8 2 11-9-6-10 6 3-11-9-8 12-1Z" fill={RED} strokeWidth={2} /></Mouse>;
    case "cong": return <Mouse coat="#5b4a42"><path d="M54 60 88 24" strokeWidth={6} /><path d="M80 10l16 16-10 8-14-14Z" fill={BLUE} /><path d="M40 30l12-4" strokeWidth={4} /></Mouse>;
    case "mualan": return <Mouse coat={GOLD}><path d="M52 58c0-24 44-24 44 0v14c-8 14-36 14-44 0Z" fill={RED} /><circle cx="65" cy="56" r="6" fill={PAPER} /><circle cx="84" cy="56" r="6" fill={PAPER} /><path d="M58 72q16 9 32 0" stroke={GOLD} strokeWidth={5} /><path d="M74 42V32" stroke={GOLD} strokeWidth={6} /></Mouse>;
    case "phure": return <Mouse coat={BLUE}><path d="M26 25q18-20 38 0Z" fill={INK} /><path d="M62 58h30v22H62Z" fill={RED} /><path d="M77 58v22M62 69h30" stroke={GOLD} /></Mouse>;
    case "phudau": return <Mouse coat="#d8717f"><path d="M54 66q22-4 24-16" /><circle cx="78" cy="42" r="8" fill={RED} /><circle cx="88" cy="50" r="7" fill={GOLD} /><circle cx="70" cy="52" r="6" fill={PAPER} /><path d="M80 58v24" stroke={BLUE} strokeWidth={4} /></Mouse>;
    case "thaydo": return <Mouse coat={INK}><path d="M24 24h34l-5-13H29Z" fill={INK} /><path d="M62 50h28v36H62Z" fill={PAPER} /><path d="M69 58h14M69 66h14M69 74h9" stroke={RED} /></Mouse>;
    case "vosu": return <Mouse coat={PAPER}><path d="M26 32h34" stroke={RED} strokeWidth={6} /><path d="M56 64 88 88M62 88 92 50" strokeWidth={5} stroke="#a8652f" /><path d="M88 88l6 4M92 50l3-6" strokeWidth={6} /></Mouse>;
    case "tihon": return <Mouse coat={BLUE} small><path d="M66 88V56" strokeWidth={4} /><path d="M66 56q-12-12 0-26 12 14 0 26Z" fill={GOLD} /></Mouse>;
    case "codau": return <Mouse coat={RED}><circle cx="42" cy="30" r="27" fill="none" stroke={GOLD} strokeWidth={8} /><circle cx="42" cy="30" r="31.500" strokeWidth={2} /><path d="M66 66l16-12 14 12-14 18Z" fill="#d8717f" /></Mouse>;
    case "cachep": return (
      <Print className="wedding-card-art">
        <path d="M8 52C20 26 54 22 72 48l20-18c-4 12-4 28 0 42L72 58C54 82 20 80 8 52Z" fill={RED} />
        <path d="M34 32q14-18 24 1M38 74q10 14 18-3" fill={GOLD} />
        <path d="M32 34q10 18 0 38M44 40q7 6 0 12 7 6 0 12M55 42q6 5 0 10 6 5 0 10" stroke={GOLD} />
        <circle cx="20" cy="48" r="4" fill={PAPER} /><path d="M8 52q-6 8-3 14" strokeWidth={2} />
      </Print>
    );
    case "gatrong": return (
      <Print className="wedding-card-art">
        <path d="M30 52C8 48 6 24 16 12c2 14 12 16 22 28" fill={BLUE} />
        <path d="M28 50c-4 24 12 34 28 32 18-2 24-20 18-46L58 28c-2 16-14 22-30 22Z" fill={GOLD} />
        <path d="M36 54q14 18 30 2-6 22-24 16Z" fill={RED} />
        <path d="M57 34c-4-18 22-22 22-2l11 5-12 5Z" fill={GOLD} />
        <path d="M58 20q0-12 7-6 5-10 9 0 9-2 4 9" fill={RED} /><path d="M76 42q8 8 1 12-6-4-1-12Z" fill={RED} />
        <circle cx="72" cy="30" r="2.500" fill={INK} stroke="none" /><path d="M46 82v12h-7M58 81v13h7" />
      </Print>
    );
    case "chimcau": return (
      <Print className="wedding-card-art">
        <path d="M8 74 34 56C36 34 54 26 66 32c4-12 20-10 20 2l9 5-10 4C84 68 60 82 38 72Z" fill={PAPER} />
        <path d="M34 56C30 34 38 16 52 10c2 16 10 26 8 42-6 10-18 12-26 4Z" fill={BLUE} /><path d="M44 28l6 22M52 22l4 26" stroke={PAPER} strokeWidth={2} />
        <circle cx="77" cy="33" r="2.500" fill={INK} stroke="none" /><path d="M48 76v13M58 75v13" stroke={RED} />
      </Print>
    );
    case "banhchung": return (
      <Print className="wedding-card-art">
        <path d="M14 32 52 16l36 18-2 42-36 14-36-16Z" fill="#6c8f3e" /><path d="M14 32l36 16 38-14M50 48v42" />
        <path d="M32 40v42M70 41v41M33 24l37 17M69 25 32 40" stroke={GOLD} strokeWidth={5} />
        <path d="M44 28q8-14 14 2-6 8-14-2Z" fill={RED} />
      </Print>
    );
    case "buongcau": return (
      <Print className="wedding-card-art">
        <path d="M50 6v40M50 22 26 44M50 22l24 22" stroke="#6c8f3e" strokeWidth={5} />
        {[[24, 50], [42, 46], [60, 46], [78, 50], [32, 66], [50, 64], [69, 66], [42, 82], [60, 82]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="9" ry="11" fill={y! > 60 ? "#87a848" : "#6c8f3e"} />)}
        <path d="M44 12q6-10 12 0l-6 12Z" fill={RED} />
      </Print>
    );
    case "ruounep": return (
      <Print className="wedding-card-art">
        <path d="M38 24h24v12c22 8 26 40 10 54H28c-16-14-12-46 10-54Z" fill="#a8652f" /><path d="M34 24q16-24 32 0Z" fill={RED} />
        <path d="M50 46 66 62 50 78 34 62Z" fill={RED} /><path d="M50 54v16M43 62h14" stroke={GOLD} /><path d="M37 34h26" stroke={GOLD} strokeWidth={5} />
      </Print>
    );
  }
}
export function CardArt({ id }: { id: CardId }) {
  return picture(id);
}

export function PalanquinArt() {
  return (
    <Print className="wedding-palanquin" box="0 0 160 100">
      <path d="M4 66h152" stroke="#a8652f" strokeWidth={7} />
      <path d="M48 38h64v44H48Z" fill={RED} /><path d="M36 40q44-52 88 0Z" fill={GOLD} /><circle cx="80" cy="12" r="5" fill={RED} />
      <path d="M62 48h36v24H62Z" fill={PAPER} /><path d="M72 72V60q8-14 16 0v12" fill="#d8717f" />
      <path d="M36 40v10M58 40v6M102 40v6M124 40v10" stroke={RED} strokeWidth={4} />
      {[16, 140].map((x) => (
        <g key={x}>
          <path d={`M${x - 10} 96q-2-30 10-30t10 30Z`} fill={BLUE} />
          <path d={`M${x - 9} 58q0-14 10-13l12 12q-10 10-22 1Z`} fill={FUR} /><circle cx={x - 4} cy="45" r="6" fill={FUR} /><circle cx={x + 5} cy="53" r="1.500" fill={INK} stroke="none" />
        </g>
      ))}
    </Print>
  );
}

export function EyeArt() {
  return (
    <Print className="wedding-eye" box="0 0 40 24">
      <path d="M2 12Q20-8 38 12 20 32 2 12Z" fill={GOLD} /><path d="M20 4v16" strokeWidth={6} />
    </Print>
  );
}
