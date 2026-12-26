# Đám Cưới Chuột Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm Đám Cưới Chuột, game xây bộ bài bảy chặng chơi được trên điện thoại và offline, vào Nhà Chơi.

**Architecture:** Luật là hàm thuần trên một đối tượng `Run` có hạt ngẫu nhiên bên trong; giao diện React chỉ gọi luật và vẽ lại. Lá bài là `<button>`, hình là SVG viết trong mã. Mọi thứ nằm ở `apps/web/src/wedding/`, theo cách của `market/` và `tohe/`.

**Tech Stack:** React, TypeScript, zod, Vitest, Playwright, axe; tất cả đã có trong repo. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-26-dam-cuoi-chuot-design.md`. Số liệu lá, mèo và chặng lấy nguyên từ các bảng trong đó.

## Global Constraints

- Không chép mã, hình, tên, chữ hay số liệu của QUARRY; không mở mã nguồn của nó khi làm.
- Không thêm thư viện. Mọi chữ người chơi thấy là tiếng Việt.
- Chữ nhỏ nhất 12 px, vùng chạm ít nhất 44 px, không cuộn ngang từ bề rộng 320 px.
- Mã game là `wedding`, tên hiển thị `Đám Cưới Chuột`, thể loại `Xây bộ bài`.
- Khóa lưu: `nha-choi:wedding:v1` và `nha-choi:wedding:sound`.
- Luật không gọi `Math.random`, `Date` hay DOM.
- Làm trên nhánh `feat/dam-cuoi-chuot` tạo từ `origin/main`, trong worktree riêng; không đụng các file chưa commit ở checkout chính. Chép spec và plan này vào worktree ở commit đầu.
- Trước mỗi commit: `npm run typecheck && npm run lint`.

## Review Focus

1. Bấm đúp Hết lượt hoặc Đánh: chỉ một hành động được tính (Task 4).
2. Bản lưu hỏng hoặc bị sửa: mở được game, không trắng màn hình, giữ số lần thắng (Task 3).
3. Mèo bỏ đi giữa lượt khi còn cú rình và lá đang chọn: cú rình mất, lá vẫn đánh được vào mèo khác (Task 1, Task 4).
4. Bộ bài còn dưới năm lá, hoặc tay hết lá trong khi mèo còn: rút được bao nhiêu thì rút, mèo cào kiệu, không treo (Task 1).
5. Tên lá dài ở màn 320 px và khi phóng chữ 200%: không tràn, nút Hết lượt vẫn thấy (Task 5).

## File Structure

| File | Việc |
|---|---|
| `apps/web/src/wedding/data.ts` | Bảng lá, mèo, chặng, mức; hàm tạo mô tả lá |
| `apps/web/src/wedding/game.ts` | Luật |
| `apps/web/src/wedding/bot.ts` | Máy chơi thử, chỉ test dùng |
| `apps/web/src/wedding/save.ts` | Đọc, kiểm và ghi bản lưu |
| `apps/web/src/wedding/Screen.tsx` | Màn chọn ngày, chọn lá, kết thúc; giữ trạng thái |
| `apps/web/src/wedding/Battle.tsx` | Màn đấu |
| `apps/web/src/wedding/art.tsx` | SVG mèo, chuột, lễ vật, kiệu |
| `apps/web/src/wedding/sound.ts` | Tiếng |
| `apps/web/src/wedding/wedding.css` | Kiểu, mọi lớp bắt đầu bằng `wedding-` |
| `apps/web/public/wedding/cover.jpg` | Ảnh bìa |

---

### Task 1: Dữ liệu và luật

**Files:** Create `data.ts`, `game.ts`; Test `apps/web/test/wedding.test.ts`

**Interfaces — Produces:**

```ts
// data.ts
export type Op =
  | { kind: "scare" | "scareAll" | "shield" | "draw" | "energy" | "heal"; n: number }
  | { kind: "hide" }   // bỏ cú rình đầu tiên của mèo được chọn
  | { kind: "bait" };  // dời cú rình từ lá chuột sang lễ vật chưa bị rình, mỗi lễ vật một cú
export type CardDef = {
  name: string; cost: number; ops: Op[];
  gift?: { feed: number; all?: true };  // có trường này là lễ vật
  dare?: Op[];                          // "Liều"
  once?: true; start?: number; unlock?: 1 | 2;
};
export const CARDS: Record<CardId, CardDef>;
// CardId: ken long trong co cachep phao mo khieng denlong bamoi nhat cong mualan
// phure phudau thaydo gatrong chimcau banhchung buongcau ruounep vosu tihon codau
export type CatId = "con" | "muop" | "khoang" | "mun" | "tamthe" | "van" | "gia";
export type CatDef = { name: string; fury: number; aims: number; bite: number;
  picks: "random" | "gift" | "cheap" | "dear" | "mouse" };
export const CATS: Record<CatId, CatDef>;
export const STOPS: CatId[][][];        // STOPS[chặng] = các nhóm có thể gặp
export const DAYS: { name: string; fury: number; hearts: number }[]; // 1/5, 1.15/5, 1.3/4
export const LATE_TURN = 9;
export function cardText(id: CardId): string; // ví dụ cachep: "Dọa 4. Cống 10."

// game.ts
export type Card = { uid: number; id: CardId };
export type Cat = { id: CatId; fury: number; max: number; aims: number[]; scratches: number };
export type Battle = { cats: Cat[]; hand: Card[]; draw: Card[]; discard: Card[]; away: Card[];
  energy: number; shield: number; turn: number };
export type Run = { seed: number; day: 0 | 1 | 2; wins: number; stop: number; hearts: number;
  deck: Card[]; nextUid: number; phase: "battle" | "reward" | "won" | "lost";
  battle: Battle | null; offers: CardId[]; turns: number };
export type GameEvent =
  | { kind: "scare" | "feed"; cat: number; n: number } | { kind: "leave"; cat: number }
  | { kind: "snatch" | "eat"; cat: number; uid: number } | { kind: "scratch"; cat: number }
  | { kind: "hurt"; n: number } | { kind: "late" };
export type Step = { run: Run; events: GameEvent[] };
export function newRun(seed: number, day: 0 | 1 | 2, wins: number): Run;
export function needsCat(id: CardId): boolean;                  // có op scare hoặc hide
export function playCard(run: Run, uid: number, cat?: number): Step | null; // null = không hợp lệ
export function endTurn(run: Run): Step | null;
export function pickReward(run: Run, id: CardId | null): Run | null;
export function aimOf(battle: Battle, uid: number): number | null; // chỉ số mèo đang rình lá
```

**Quyết định không suy ra được từ chữ ký:**
- Ngẫu nhiên: mulberry32 trên `run.seed`; mỗi lần rút số thì ghi hạt mới vào `Run` trả về. Không sửa đối tượng đầu vào.
- Mèo bỏ đi giữ nguyên chỗ trong `cats` với `fury: 0`, `aims: []`, `scratches: 0`, nên chỉ số mèo không đổi trong một chặng.
- `playCard`: trừ sức, xét lá có bị rình không, gỡ cú rình, rời tay, chạy `ops` rồi `dare` nếu lúc bấm lá đang bị rình. `cat` bỏ trống được khi chỉ còn một mèo. `hide` cần mèo còn cú rình, nếu mèo không có thì phần đó bỏ qua. Lá `once` vào `away`, lá khác vào `discard`.
- `endTurn`: duyệt mèo theo thứ tự, từng cú rình rồi từng cú cào; mèo no bỏ đi thì bỏ qua cú còn lại. Tiếp theo là phạt lỡ giờ lành khi `turn >= LATE_TURN`. Hết tim thì `lost` ngay và được xét trước thắng chặng. Còn mèo thì sang lượt mới: tay vào `discard`, `shield = 0`, `energy = 3`, rút 5, chọn cú rình.
- Mèo Già rình ba lá khi `turn % 3 === 0`, còn lại hai lá. Lượt đầu là 1. Lá đắt/rẻ bằng nhau thì lấy lá đứng trước trên tay. `mouse` và `gift` hết lá đúng loại thì chọn ngẫu nhiên lá còn lại.
- Hung hăng sau nhân mức làm tròn bằng `Math.round`.
- Qua chặng 1–6: hồi 1 tim không quá `DAYS[day].hearts`, `phase: "reward"`, `battle: null`, ba `offers` khác nhau từ các lá không thuộc bộ đầu và có `unlock ?? 0 <= wins`. Chọn xong mới tạo chặng sau.

- [ ] **Step 1: Viết test thất bại**

Dùng một hàm `battle(over: Partial<Battle>, deck?: CardId[])` trong file test để dựng `Run` ở chặng 1 với tay và mèo định sẵn.

```ts
it("bộ đầu có 10 lá và 24 loại lá", () => {
  expect(newRun(1, 0, 0).deck).toHaveLength(10);
  expect(Object.keys(CARDS)).toHaveLength(24);
});
it("cùng hạt cho cùng chuyến, không sửa đầu vào", () => {
  const a = newRun(7, 0, 0), copy = structuredClone(a);
  expect(endTurn(a)).toEqual(endTurn(newRun(7, 0, 0)));
  expect(a).toEqual(copy);
});
it("đánh lá bị rình thì cứu được", …)       // hết lượt: hearts 5, away rỗng
it("chuột bị vồ mất đến hết chặng", …)       // hearts 4, uid trong away, vẫn trong run.deck
it("mèo ăn lễ vật", …)                       // cachep để lại: fury 14→4, hearts 5, uid không còn trong run.deck
it("che chặn vồ và hết lượt thì mất", …)     // long rồi hết lượt với một cú rình: hearts 5, shield mới 0
it("Mèo Vằn vồ mất 2 tim", …)
it("Phù Rể dọa 4, bị rình thì 9", …)
it("Bà Mối dời cú rình sang Cá Chép", …)     // aimOf(cachep) = 0, aimOf(ken) = null
it("Rượu Nếp cống 6 cho mọi mèo", …)
it("Cô Dâu một lần mỗi chặng, tim không quá mức", …)
it("mèo no giữa chừng thì bỏ cú rình còn lại", …) // Tam Thể fury 8, rình cachep rồi ken: hearts 5, sang chặng
it("mèo bỏ đi giữa lượt không đổi chỉ số mèo kia", …)
it("bài ít hơn năm lá thì rút hết, tay trống thì mèo cào", …) // deck 0 lá: hearts 4, không ném lỗi
it("lượt 9 mất 1 tim dù đã che", …)
it("hết tim xét trước khi thắng chặng", …)   // hearts 1, bị vồ rồi mèo sau ăn no: phase "lost"
it("từ chối thao tác sai", …)                // thiếu sức, uid lạ, hai mèo mà thiếu cat, mèo đã đi, sai phase: null
it("qua chặng hồi 1 tim và mời ba lá khác nhau", …)
it("lá chưa mở không được mời", …)           // 200 hạt, wins 0: không có unlock; wins 2: gặp đủ bốn
it("qua chặng 7 thì thắng", …)
```

Mỗi `…` là phần dựng thế bài và đúng các `expect` ghi trong chú thích hoặc trong tên test.

- [ ] **Step 2:** `npx vitest run apps/web/test/wedding.test.ts` → FAIL vì chưa có module.
- [ ] **Step 3:** Viết `data.ts` theo các bảng trong spec, rồi `game.ts` theo giao diện và quyết định trên.
- [ ] **Step 4:** Chạy lại lệnh ở Step 2 → PASS.
- [ ] **Step 5:** Commit `feat(web): add Đám Cưới Chuột rules`.

### Task 2: Máy chơi thử và cân độ khó

**Files:** Create `bot.ts`; Test `apps/web/test/wedding-balance.test.ts`; có thể sửa số trong `data.ts` và bảng tương ứng trong spec.

**Interfaces:**
- Consumes: Task 1.
- Produces: `export function playRun(seed: number, day: 0 | 1 | 2, wins: number, style: "smart" | "random"): Run`

Máy `smart`: mỗi bước thử mọi lá và mèo hợp lệ cộng với Hết lượt, chấm trạng thái sau khi giả lập Hết lượt bằng `40 × tim − tổng hung hăng còn lại − 6 × lễ vật mất hẳn`, chọn điểm cao nhất. Không đọc thứ tự chồng rút: xáo bản sao bằng hạt riêng trước khi giả lập. Máy `random` chọn đều trong các thao tác hợp lệ.

- [ ] **Step 1: Viết test**, 300 hạt mỗi trường hợp, `wins: 0`:

```ts
expect(finished).toBe(300);                       // mọi mức, cả hai kiểu máy
expect(smart[0]).toBeGreaterThanOrEqual(0.45); expect(smart[0]).toBeLessThanOrEqual(0.75);
expect(smart[0]).toBeGreaterThan(smart[1]); expect(smart[1]).toBeGreaterThan(smart[2]);
expect(random[0]).toBeLessThan(0.2);
expect(averageTurnsOfWins).toBeGreaterThanOrEqual(25); expect(averageTurnsOfWins).toBeLessThanOrEqual(50);
```

- [ ] **Step 2:** `npx vitest run apps/web/test/wedding-balance.test.ts` → FAIL vì chưa có `bot.ts`.
- [ ] **Step 3:** Viết `bot.ts`. Test phải xong dưới 60 giây.
- [ ] **Step 4:** Nếu lệch ngưỡng, chỉnh lần lượt: hung hăng của mèo, số Dọa/Cống, hệ số mức. Không đổi 5 lá, 3 sức, 7 chặng hay ngưỡng test. Ghi số cuối vào bảng trong spec.
- [ ] **Step 5:** In thêm tỉ lệ thắng theo từng lá được chọn; lá nào chênh hơn 15 điểm phần trăm so với trung bình thì chỉnh rồi chạy lại. Bảng này chỉ để xem, không thành test.
- [ ] **Step 6:** Chạy cả hai file test wedding → PASS. Commit `feat(web): balance Đám Cưới Chuột with a bot`.

### Task 3: Lưu

**Files:** Create `save.ts`; Test `apps/web/test/wedding-save.test.ts`

**Interfaces — Produces:**

```ts
export type WeddingSave = { wins: number; dayUnlocked: 0 | 1 | 2; run: Run | null;
  seen: { mouse: boolean; gift: boolean } };
export function loadWedding(): WeddingSave;
export function saveWedding(save: WeddingSave): boolean; // false khi bộ nhớ từ chối
export function recordWin(save: WeddingSave, run: Run): WeddingSave; // wins+1, mở mức sau
export function readMuted(): boolean;
export function saveMuted(muted: boolean): void;
```

`run` được kiểm riêng với phần còn lại. Ngoài kiểu zod, chuyến hợp lệ khi: `uid` trong `deck` không trùng; mỗi lá trong `hand/draw/discard/away` có mặt đúng một lần và khớp `deck`; mọi `aims` trỏ tới lá trên tay và không trùng; tim từ 1 tới mức tối đa khi đang chơi; `phase: "battle"` đi cùng `battle` khác null; `reward` có đúng ba lá mời.

- [ ] **Step 1: Test** (mẫu cách giả `localStorage` xem `market-save.test.ts`): lưu rồi đọc ra bằng nhau ở cả bốn phase; chưa có gì → `{ wins: 0, dayUnlocked: 0, run: null, seen: { mouse: false, gift: false } }`; chuỗi `"{"` → mặc định; lá lạ, `aims` trỏ sai, `uid` trùng → `run: null` nhưng `wins` giữ nguyên; `setItem` ném lỗi → `false`; `recordWin` ở mức 0 mở mức 1, thắng lại mức 0 không khóa mức 2 đã mở.
- [ ] **Step 2:** `npx vitest run apps/web/test/wedding-save.test.ts` → FAIL.
- [ ] **Step 3:** Viết `save.ts`.
- [ ] **Step 4:** Chạy lại → PASS. Commit `feat(web): save Đám Cưới Chuột runs`.

### Task 4: Chơi trọn một chuyến và gắn vào Nhà Chơi

**Files:**
- Create `Screen.tsx`, `Battle.tsx`, `art.tsx`, `wedding.css`, `apps/web/public/wedding/cover.jpg`
- Modify `apps/web/src/App.tsx` (mọi chỗ có `tohe`: lazy import, `Destination`, điều kiện focus, `telemetryScreen`, `hubStyle`, nút menu với `🐭` và `Xây bộ bài · Offline`, `PwaStatus`, prop của `Home`, khối `<main id="wedding-main">`)
- Modify `apps/web/src/screens/Home.tsx` (`wedding: { size: "wide", photo: true }` sau `tohe`, prop `onWedding`, mục trong `games`), `components/GameArt.tsx`, `components/game-art.css`
- Test `apps/web/e2e/wedding.spec.ts`, `apps/web/test/wedding-screen.test.tsx`

**Interfaces:**
- Consumes: Task 1, Task 3.
- Produces: `WeddingScreen({ onBack }: { onBack: () => void })`; `Battle({ run, seen, onStep }: { run: Run; seen: WeddingSave["seen"]; onStep: (step: Step) => void })`; `CatArt({ id })`, `CardArt({ id })`, `PalanquinArt()`.

Mô tả ở Home: `Rước dâu qua mặt lũ mèo. Đánh lá đang bị rình để cứu, hoặc cống lễ cho mèo no.`

**Chữ và nhãn cố định:**
- Vùng game: `role="region"`, `aria-label="Đám Cưới Chuột"`, có `data-phase`, `data-stop`, `data-turn`.
- Lá: `Chuột Kèn, 1 sức, đang bị Mèo Mun rình`; không bị rình thì bỏ vế cuối. Lá đang chọn có `aria-pressed="true"`.
- Nút: `Đánh` khi còn một mèo hoặc lá không cần mèo; nếu không thì `Đánh vào Mèo Mun`. Các nút khác: `Hết lượt`, `Lên đường`, `Đi tiếp chuyến dở`, `Bỏ qua`, `Chuyến mới`, `Về Nhà Chơi`.
- Dự báo trên Hết lượt: `Mất 1 tim. Mèo Mun vồ Chuột Kèn.`; `Mèo Mun ăn Cá Chép.`; không có gì thì `Lượt này an toàn.` Lấy từ `events` của `endTurn(run)` chạy thử, nhưng không tiết lộ bài lượt sau.
- Nhắc lần đầu: `Mèo đang rình lá này. Đánh lá để cứu, hoặc để lại và mất tim.` và `Mèo rình lễ vật. Để lại thì mèo ăn no và bớt hung hăng, nhưng bạn mất lá này.`
- Kết quả từng lượt được đọc qua một `role="status"`.

Chống bấm đúp: hàm xử lý đọc `run` mới nhất từ ref; Hết lượt chỉ nhận khi `turn` còn bằng lúc nút được vẽ. Bắt đầu chuyến mới khi còn chuyến dở phải hỏi lại bằng `Dialog` có sẵn. Hạt mới lấy từ `cryptoRandom.int(1, 2 ** 31)`.

Hình: nét `#2b1a14` dày 3 trên khung 100×100, nền giấy `#f6e7c8`, đỏ `#c0392b`, vàng `#e3a72f`, chàm `#2f5d7c`. Mỗi mèo khác màu lông và hoa văn; mỗi lá chuột cầm món đúng tên lá.

- [ ] **Step 1: Test thất bại.** `wedding-screen.test.tsx`: bấm Hết lượt hai lần liền trong cùng một khung hình chỉ tăng `data-turn` 1; mèo thứ nhất bỏ đi khi lá đang chọn thì nút còn lại đánh vào mèo thứ hai; dự báo đúng với kết quả thật trên 50 hạt. `wedding.spec.ts`: mở từ Home; lá bị rình có nhãn đúng; đánh một lá; Hết lượt; tải lại trang thấy cùng tay bài sau `Đi tiếp chuyến dở`; chỉ dùng Tab và Enter để qua chặng 1 rồi chọn lá; bản lưu đặt sẵn ở chặng 7 với Mèo Già còn 1 hung hăng → thắng → `Ngày gió` mở.
- [ ] **Step 2:** `npx vitest run apps/web/test/wedding-screen.test.tsx` → FAIL.
- [ ] **Step 3:** Viết giao diện và hình, rồi gắn vào Nhà Chơi.
- [ ] **Step 4:** Chụp ảnh bìa 1200×800 từ màn đấu thật, JPEG dưới 200 KB.
- [ ] **Step 5:** `npm run build && npx playwright test wedding home loading --project=chromium` và `npx vitest run apps/web/test` → PASS.
- [ ] **Step 6:** Commit `feat(web): add Đám Cưới Chuột to Nhà Chơi`.

### Task 5: Điện thoại, trợ năng, tiếng và offline

**Files:** Create `sound.ts`; Modify `Screen.tsx`, `Battle.tsx`, `wedding.css`, `README.md` (một đoạn theo mẫu Võ Đài Tò He); Test: thêm vào `apps/web/e2e/wedding.spec.ts`

**Interfaces — Produces:** `createWeddingSound(muted: boolean): { play(events: GameEvent[]): void; setMuted(muted: boolean): void; dispose(): void } | null`. Tạo sau lần bấm đầu tiên. Nút có nhãn `Âm thanh: đang bật` / `Âm thanh: đang tắt`.

- [ ] **Step 1: Test thất bại:**
  - Ở 320×568, 390×844, 844×390 và 1280×800, với tay bài có tên dài nhất: không cuộn ngang, `Hết lượt` nằm trọn trong khung nhìn, mọi chữ ≥ 12 px, mọi nút ≥ 44×44 px.
  - Ở 390×844 với `html { font-size: 200% }`: không chữ nào tràn khỏi lá (`scrollWidth <= clientWidth`), vẫn bấm được Hết lượt.
  - axe không có lỗi WCAG A/AA ở màn chọn ngày, màn đấu, màn chọn lá và màn kết thúc.
  - `reducedMotion: "reduce"`: không có animation nào đang chạy.
  - Offline trên context cảm ứng: tải lại khi mất mạng, mở game và qua được một lượt bằng `tap()`.
  - Tắt tiếng, tải lại: nút vẫn ghi `đang tắt`.
- [ ] **Step 2:** `npx playwright test wedding --project=chromium` → FAIL ở các mục mới.
- [ ] **Step 3:** Viết `sound.ts` và chỉnh giao diện tới khi đạt. Tiếng cho `scare`, `feed`/`eat`, `snatch`, `leave`, `hurt`, thắng và thua; mỗi tiếng dưới 0,6 giây.
- [ ] **Step 4:** Xem ảnh chụp cả bốn cỡ màn hình bằng mắt và sửa chỗ che, lệch hoặc khó đọc.
- [ ] **Step 5:** Kiểm tra toàn bộ: `npm run typecheck && npm run lint && npm test && npm run test:e2e` → PASS trên cả Chromium, Firefox và WebKit.
- [ ] **Step 6:** Commit `feat(web): polish Đám Cưới Chuột for phones and offline`.

## Sau khi xong

Còn một việc máy không làm thay được: mời khoảng năm người chơi chặng 1 trên điện thoại thật, không giải thích trước, rồi hỏi mèo rình nghĩa là gì.
