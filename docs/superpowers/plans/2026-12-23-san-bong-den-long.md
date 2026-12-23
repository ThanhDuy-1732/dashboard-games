# Kế hoạch triển khai Sân Bóng Đèn Lồng

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm vào Nhà Chơi game bóng đá đường phố 3D 5 đấu 5, trong đó chuyền bóng thắp đèn lồng và đèn làm cú sút hiểm hơn.

**Architecture:** Luật là hàm TypeScript thuần, chạy bước cố định 1/60 giây với bộ sinh số theo seed, nên máy đấu máy được trong Vitest. Three.js chỉ đọc trạng thái trận để vẽ. React lo màn hình, cảm ứng, bàn phím và lưu.

**Tech Stack:** TypeScript, React 19, Three.js 0.187, Web Audio, Vitest, Playwright. Tất cả đã có trong repo.

**Spec:** [2026-12-23-san-bong-den-long-design.md](../specs/2026-12-23-san-bong-den-long-design.md)

## Global Constraints

- Node ≥ 24.11. Không thêm dependency.
- Không chép code, tên, hình hay lời thoại của Lantern Coast.
- Chữ trên giao diện bằng tiếng Việt. Tên game: `Sân Bóng Đèn Lồng`. Page id: `football`.
- Trận 180 giây, một hiệp, 5 đấu 5, tối đa 5 đèn, `STEP = 1 / 60`.
- Nút cảm ứng cao tối thiểu 48px. Chơi được ở 390×844 và 844×390.
- Khoá lưu: `nha-choi:football:v1` và `nha-choi:football:sound`.
- Mẫu tham chiếu là `apps/web/src/delivery/` trên `origin/main`. Không sửa game khác.

## Review Focus

1. Chạm nút ngắn hơn một khung hình: vẫn phải chuyền hoặc sút. Kiểm ở Task 4.
2. Đang giữ nút Cướp bóng thì có bóng: không được tự sút khi thả tay. Kiểm ở Task 2.
3. Bóng kẹt ở góc tường: trận không được đứng yên. Kiểm ở Task 3.
4. Dữ liệu lưu hỏng hoặc bị chặn lưu: game vẫn mở và chơi được. Kiểm ở Task 5.
5. Ngón tay trượt khỏi cần ảo, hoặc có cuộc gọi đến khi đang giữ: cầu thủ không được chạy mãi. Kiểm ở Task 4.

## Cấu trúc tệp

Tất cả nằm trong `apps/web/`.

| Tệp | Việc |
|---|---|
| `src/football/pitch.ts` | Kiểu dữ liệu, kích thước sân, bảng đối thủ, hằng số cân bằng |
| `src/football/game.ts` | Luật và bước mô phỏng |
| `src/football/ai.ts` | Quyết định của cầu thủ do máy điều khiển |
| `src/football/controls.ts` | Gộp cảm ứng và bàn phím thành `Input` |
| `src/football/scene.ts` | Cảnh Three.js |
| `src/football/sound.ts` | Âm thanh |
| `src/football/save.ts` | Lưu tiến độ |
| `src/football/Screen.tsx`, `football.css` | Màn hình |
| `test/football.test.ts`, `e2e/football.spec.ts` | Kiểm thử |

---

### Task 1: Bóng, chạy, chuyền, sút và đèn lồng

**Files:**
- Create: `apps/web/src/football/pitch.ts`, `apps/web/src/football/game.ts`
- Test: `apps/web/test/football.test.ts`

**Interfaces — Produces** (`pitch.ts` khai báo kiểu và hằng số, `game.ts` khai báo hàm):

```ts
export const STEP = 1 / 60;
export const HALF_LENGTH = 20;      // x từ -20 tới 20, đội nhà tấn công về +x
export const HALF_WIDTH = 12;       // z từ -12 tới 12
export const GOAL_HALF = 2.5;
export const GOAL_HEIGHT = 2.2;
export const MATCH_SECONDS = 180;
export const MAX_LIGHTS = 5;
export type Team = 0 | 1;           // 0 là người chơi
export interface Player { x: number; z: number; heading: number; speed: number; stamina: number; stun: number }
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: number | null; lastTouch: number;
  pass: { from: number; x: number; z: number } | null;   // đường chuyền đang bay
}
export interface Input { x: number; z: number; sprint: boolean; pass: boolean; shoot: boolean }
export interface Rival {
  id: "de" | "vua" | "kho" | "xom-chai" | "pho-co" | "ben-xe";
  name: string; color: number;
  pace: number; reaction: number; keeper: number;   // hệ số tốc độ, giây phản xạ, hệ số cản phá
  press: 1 | 2 | 3; line: number; passing: number;  // số người áp sát, độ dâng (m), thiên hướng chuyền 0..1
}
export interface Match {
  rival: Rival; rng: number; players: Player[]; ball: Ball;
  lights: [number, number]; held: number;           // giây cầu thủ hiện tại đã giữ bóng
  active: number; charge: number | null; previous: { pass: boolean; shoot: boolean };
  phase: "kickoff" | "play" | "goal" | "over"; phaseTime: number;
  timeLeft: number; golden: number | null;          // giây đã đá bàn thắng vàng
  score: [number, number];
  counts: { kick: number; bounce: number; tackle: number; save: number; light: number };
}
export const teamOf: (index: number) => Team;       // 0–4 là đội 0, 5–9 là đội 1; 0 và 5 là thủ môn
export function createMatch(rival: Rival, seed: number): Match;
export function stepMatch(match: Match, input: Input | null): void;  // null: máy đá cả hai đội
export function passTarget(match: Match, passer: number, aimX: number, aimZ: number): number;
export function shot(charge: number, lights: number, stamina: number): { speed: number; spread: number };
```

- [ ] **Step 1: Tạo nhánh riêng**

Thư mục chính đang có nhiều thay đổi chưa commit, nên dùng superpowers:using-git-worktrees để tạo worktree nhánh `feat/football` từ `origin/main`. Chép spec và kế hoạch này sang đúng đường dẫn cũ trong worktree, rồi chạy `npm ci`.

- [ ] **Step 2: Viết test thất bại**

```ts
const rival = RIVALS[0]!;
const still: Input = { x: 0, z: 0, sprint: false, pass: false, shoot: false };

it("bóng bật tường và luôn ở trong sân") // đặt bóng z=11.5, vz=20, chạy 60 bước: vz đổi dấu, |z| <= 12
it("đẩy cần lên thì cầu thủ tiến về khung thành đối phương") // x=1 trong 30 bước: x tăng, z đổi < 0.1
it("chạy nhanh hơn khi tăng tốc, tốn thể lực và hồi khi đứng yên")
it("dưới 25% thể lực thì chạy chậm hơn")
it("chuyền chọn đồng đội đúng hướng ngắm, không chọn chính mình")
it("đường chuyền 5 m trở lên thắp một đèn, ngắn hơn thì không")
it("đèn dừng ở 5")
it("giữ bóng 4 giây tắt một đèn, 8 giây tắt hai đèn")
it("đối phương kiểm soát bóng thì đèn của đội mất bóng về 0")

expect(shot(0, 0, 1)).toEqual({ speed: 14, spread: 0.14 });
expect(shot(1, 0, 1).speed).toBe(24);
expect(shot(1, 5, 1).speed).toBeCloseTo(28.8);
expect(shot(1, 5, 1).spread).toBeCloseTo(0.056);
expect(shot(1, 5, 0.2).spread).toBeCloseTo(0.096);
```

- [ ] **Step 3: Chạy và xác nhận thất bại**

Run: `npx vitest run apps/web/test/football.test.ts`
Expected: FAIL vì chưa có `football/game.js`.

- [ ] **Step 4: Viết `pitch.ts` và `game.ts`**

- Tốc độ: chạy 5.5 m/s, tăng tốc 7.6 m/s, dẫn bóng nhân 0.9, mệt nhân 0.75. Đội 1 nhân thêm `rival.pace`.
- Thể lực mỗi giây: tăng tốc −0.10, chạy +0.04, đứng +0.08. Kẹp trong 0..1.
- `shot`: `speed = (14 + 10 * charge) * (1 + 0.04 * lights)`, `spread = 0.14 * (1 - 0.12 * lights) + (stamina < 0.25 ? 0.04 : 0)` radian. `charge` tăng từ 0 đến 1 trong 0.8 giây.
- Người giữ bóng dẫn bóng cách chân 0.6 m. Cầu thủ nhận bóng tự do khi cách dưới 0.9 m và bóng thấp hơn 1.2 m. Người vừa đá không nhận lại trong 0.3 giây.
- Bóng lăn giảm 6 m/s mỗi giây. Bật tường giữ 70% tốc độ. Trọng lực 18 m/s².
- `passTarget` lấy đồng đội có góc lệch nhỏ nhất so với hướng ngắm, cộng 0.02 rad cho mỗi mét khoảng cách. Không có hướng ngắm thì dùng hướng đang nhìn. Bóng chuyền tới vị trí người nhận sau 0.4 giây.
- Độ dài đường chuyền đo từ `ball.pass` tới chỗ nhận.
- Số ngẫu nhiên chỉ lấy từ `match.rng`, không dùng `Math.random`.

- [ ] **Step 5: Chạy lại**

Run: `npx vitest run apps/web/test/football.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit** — `git add apps/web/src/football apps/web/test/football.test.ts docs/superpowers && git commit -m "feat(web): add football ball, passing and lantern rules"`

---

### Task 2: Phòng ngự, thủ môn, bàn thắng và hết trận

**Files:**
- Modify: `apps/web/src/football/game.ts`
- Test: `apps/web/test/football.test.ts`

**Interfaces**
- Consumes: `Match`, `Input`, `stepMatch`, `shot` ở Task 1.
- Produces: `winner(match: Match): Team | null`, `keeperChance(speed: number, factor: number, golden: number | null): number`.

- [ ] **Step 1: Viết test thất bại**

```ts
expect(keeperChance(14, 1, null)).toBeCloseTo(0.95);
expect(keeperChance(28.8, 1, null)).toBeCloseTo(0.432);
expect(keeperChance(28.8, 1, 60)).toBeLessThan(0.2);

it("bóng qua vạch giữa hai cột, dưới xà thì tính bàn")       // cao hơn 2.2 m thì bật lại
it("sau bàn thắng, đội thủng lưới giao bóng và đèn hai đội về 0")
it("cướp bóng trong tầm 1.5 m làm bóng rời chân hoặc người cướp khựng 0.6 giây")
it("đổi người chọn đồng đội gần bóng tiếp theo, không chọn thủ môn")
it("nhận đường chuyền thì chuyển quyền điều khiển sang người nhận")
it("giữ nút sút từ lúc phòng ngự, có bóng rồi thả tay thì không sút")
it("mất bóng khi đang lấy đà thì huỷ cú sút")
it("hết 180 giây có tỉ số thì kết thúc, hoà thì đá bàn thắng vàng")
it("bàn thắng vàng kết thúc trận ngay")
```

- [ ] **Step 2: Chạy, xác nhận thất bại** — `npx vitest run apps/web/test/football.test.ts`

- [ ] **Step 3: Hiện thực**

- `keeperChance = clamp(0.95 - (speed - 14) * 0.035, 0.25, 0.95) * factor * max(0.4, 1 - golden * 0.01)`. Đội 0 dùng `factor = 0.9`, đội 1 dùng `rival.keeper`. Mỗi cú sút chỉ xét một lần, khi bóng vào tầm 1.3 m.
- Cản được cú sút dưới 20 m/s thì bắt dính, nhanh hơn thì đẩy ra. Thủ môn giữ bóng tối đa 3 giây rồi tự chuyền.
- Cướp bóng thành công với xác suất 0.55, cộng 0.15 khi đứng trước mặt, trừ 0.2 khi mệt. Người vừa đoạt bóng không bị cướp trong 0.5 giây.
- `charge` chỉ khác `null` khi nút sút được *bấm mới* lúc đội 0 đang có bóng. Cướp bóng và đổi người cũng chỉ nhận lần bấm mới.
- `kickoff` 1 giây, `goal` 2 giây. Đồng hồ chỉ chạy trong `play`. Mất bóng thì `active` tự chuyển sang người gần bóng nhất.

- [ ] **Step 4: Chạy lại** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat(web): add football defending, keepers and match end"`

---

### Task 3: Máy đá và cân bằng

**Files:**
- Create: `apps/web/src/football/ai.ts`
- Modify: `apps/web/src/football/pitch.ts` (bảng `RIVALS`), `apps/web/src/football/game.ts`
- Test: `apps/web/test/football.test.ts`

**Interfaces — Produces:**

```ts
export interface Order { x: number; z: number; sprint: boolean; act: "none" | "pass" | "shoot" | "tackle" }
export function decide(match: Match, index: number): Order;   // ai.ts
export const RIVALS: readonly Rival[];                        // pitch.ts, đúng thứ tự bảng dưới
export const FRIENDLY: readonly [Rival, Rival, Rival];
export const CUP: readonly [Rival, Rival, Rival];
```

| id | Tên | pace | reaction | keeper | press | line | passing |
|---|---|---|---|---|---|---|---|
| `de` | Đội Dễ | 0.86 | 0.50 | 0.75 | 1 | 0 | 0.4 |
| `vua` | Đội Vừa | 0.94 | 0.30 | 0.88 | 1 | 1 | 0.5 |
| `kho` | Đội Khó | 1.00 | 0.18 | 1.00 | 2 | 2 | 0.6 |
| `xom-chai` | Xóm Chài | 0.90 | 0.40 | 0.85 | 1 | -4 | 0.3 |
| `pho-co` | Phố Cổ | 0.94 | 0.28 | 0.92 | 1 | 1 | 0.85 |
| `ben-xe` | Bến Xe | 1.00 | 0.18 | 0.96 | 3 | 5 | 0.5 |

Các số này là điểm bắt đầu, được phép chỉnh ở Step 4. Khi máy đá thay đội 0, dùng chỉ số của `vua`.

- [ ] **Step 1: Viết test thất bại**

```ts
function play(rival: Rival, seed: number) {
  const match = createMatch(rival, seed);
  let steps = 0;
  while (match.phase !== "over" && steps++ < 60 * 600) stepMatch(match, null);
  return match;
}
const seeds = Array.from({ length: 40 }, (_, seed) => seed + 1);

it.each(RIVALS)("$name: 40 trận đều kết thúc, tổng bàn trung bình từ 1.5 đến 8")
it("tỉ lệ thắng của đội nhà giảm dần từ Dễ, Vừa tới Khó, và Khó vẫn thắng được")
it("cùng seed cho cùng kết quả")
it("bóng và cầu thủ luôn là số hữu hạn, nằm trong sân hoặc trong khung thành")
it("bóng tự do không nằm yên quá 5 giây")          // gồm cả khi đặt bóng ở bốn góc
it("Bến Xe áp sát cao hơn Xóm Chài")               // so vị trí x trung bình khi đội 0 có bóng
it("đội có 5 đèn ghi bàn từ cùng vị trí nhiều hơn đội không đèn") // 200 cú sút mỗi bên
```

- [ ] **Step 2: Chạy, xác nhận thất bại** — `npx vitest run apps/web/test/football.test.ts`

- [ ] **Step 3: Viết `decide`**

- Mỗi cầu thủ có vị trí gốc: hậu vệ, cánh trái, cánh phải, tiền đạo. Vị trí dịch theo bóng và `line`.
- Có bóng: trong tầm 11 m và góc sút thoáng thì sút. Bị áp sát trong 2.5 m hoặc trúng tỉ lệ `passing` thì chuyền cho người thoáng nhất. Còn lại dẫn bóng về khung thành.
- Không bóng: `press` người gần nhất đuổi bóng và cướp, những người khác giữ vị trí giữa đối thủ và khung thành.
- Bóng tự do: người gần nhất của mỗi đội luôn chạy tới bóng.
- Thủ môn đứng trên đoạn nối bóng với tâm khung thành, cách vạch tối đa 2 m.
- Máy chỉ đổi quyết định sau mỗi `reaction` giây. Đồng đội của người chơi cũng dùng `decide`, nhưng cầu thủ `active` thì không.

- [ ] **Step 4: Chạy và chỉnh số** — chỉ sửa `RIVALS` và hằng số trong `pitch.ts`, không nới điều kiện test. Expected: PASS, cả tệp chạy dưới 20 giây.
- [ ] **Step 5: Commit** — `git add apps/web && git commit -m "feat(web): add football AI and balance simulations"`

---

### Task 4: Bản chơi thử 3D có cảm ứng

**Files:**
- Create: `apps/web/src/football/controls.ts`, `scene.ts`, `Screen.tsx`, `football.css`
- Modify: `apps/web/src/App.tsx`
- Test: `apps/web/test/football.test.ts`, `apps/web/e2e/football.spec.ts`

**Interfaces**
- Consumes: `createMatch`, `stepMatch`, `winner`, `FRIENDLY`.
- Produces:

```ts
export interface Controls {
  press(source: string, button: "pass" | "shoot" | "sprint"): void;
  release(source: string): void;
  stick(x: number, z: number): void;               // mỗi trục -1..1
  read(): Input;                                   // gọi một lần mỗi STEP
  clear(): void;
}
export function createControls(): Controls;
export interface FootballScene { render(match: Match, seconds: number, reducedMotion: boolean): void; dispose(): void }
export function createFootballScene(canvas: HTMLCanvasElement): FootballScene;
export function FootballScreen(props: { onBack: () => void }): JSX.Element;
```

- [ ] **Step 1: Viết unit test thất bại cho `controls.ts`**

```ts
it("bấm và thả trước khi đọc vẫn cho đúng một bước có nút được bấm")
// press("p1","pass"); release("p1"); read().pass === true; read().pass === false
it("hai nguồn cùng giữ một nút, thả một nguồn thì nút vẫn giữ")
it("clear đưa cần về 0 và thả mọi nút")
it("cần đẩy chéo hết cỡ không nhanh hơn đẩy thẳng")   // Math.hypot(x, z) <= 1
```

- [ ] **Step 2: Viết e2e thất bại**

Chép phần `test.use` chọn GPU từ `e2e/delivery.spec.ts`. Mở game bằng nút `Sân Bóng Đèn Lồng` ở thanh bên. Vùng game là `region` cùng tên, có `data-phase`, `data-score="0-0"`, `data-lights`, và `data-active-x` làm tròn 0.1 m.

```ts
test("bàn phím: vào trận, chạy lên, tạm dừng và tiếp tục")
test("cảm ứng 390×844: kéo cần lên thì data-active-x tăng, thả tay thì cầu thủ dừng")
test("touchCancel khi đang kéo cần thì cầu thủ dừng")
test("chạm nhanh nút Chuyền khi giao bóng thì bóng rời chân")
test("844×390: cần ảo, ba nút, tỉ số và nút tạm dừng không đè nhau")
```

- [ ] **Step 3: Chạy, xác nhận thất bại**

Run: `npx vitest run apps/web/test/football.test.ts` và `npm run test:e2e -- football.spec.ts --project=chromium`

- [ ] **Step 4: Viết cảnh**

- Máy quay đứng phía sau và trên bóng, nhìn về +x, giữ bóng ở khoảng một phần ba dưới màn hình. Màn hình dọc dùng góc nhìn rộng hơn. Phải thấy được khung thành khi bóng qua giữa sân.
- Sân gạch ban đêm, tường thấp, nhà phố đơn giản phía sau, năm đèn lồng lớn ở mỗi đường biên. Số đèn sáng theo đội đang có bóng.
- Cầu thủ dựng từ khối hộp, chân đung đưa theo tốc độ. Đội nhà màu `0xd9483b`, đối thủ theo `rival.color`. Người đang điều khiển có vòng sáng dưới chân, người sẽ nhận bóng có vòng mảnh.
- Dùng `InstancedMesh`, giới hạn pixel ratio 1.5, và `dispose` giống `delivery/scene.ts`. Giảm chuyển động thì tắt rung máy quay và nhún chân.

- [ ] **Step 5: Viết `Screen.tsx`, CSS và gắn vào `App.tsx`**

- Vòng lặp, tự tạm dừng, xử lý mất WebGL theo `delivery/Screen.tsx`.
- Cần ảo nổi: chạm đâu ở nửa trái thì tâm cần ở đó, bán kính 56px. Nút 1 và 2 đổi nhãn theo tình huống: `Chuyền`/`Đổi người`, `Sút`/`Cướp bóng`.
- Khi giữ nút sút, hiện thanh lực quanh nút.
- Bản này chỉ có Giao hữu với ba độ khó, màn tạm dừng và màn kết quả.
- `App.tsx`: thêm lazy import, `"football"` vào `Destination`, nút ở thanh bên và khối `<main id="football-main">`. Thêm `page === "football"` vào các điều kiện đang có `page === "delivery"`: focus, `telemetryScreen`, `hubStyle`, `PwaStatus`.

- [ ] **Step 6: Chạy lại** — hai lệnh ở Step 3 và `npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 7: Commit** — `git add apps/web && git commit -m "feat(web): add playable 3D football match"`

- [ ] **Step 8: DỪNG để người dùng chơi thử trên điện thoại**

Chạy `npm run build:web`, rồi `npm run preview --workspace @nha-choi/web -- --host 0.0.0.0 --port 5180`. Đưa địa chỉ `http://<IP mạng nội bộ>:5180` cho người dùng mở trên điện thoại cùng Wi-Fi. Hỏi ba điều: điều khiển có dễ không, có hiểu đèn lồng để làm gì không, trận quá dễ hay quá khó. Chỉnh theo góp ý và chạy lại kiểm thử. Chỉ sang Task 5 khi người dùng đồng ý.

---

### Task 5: Cúp, lưu tiến độ, âm thanh và hướng dẫn

**Files:**
- Create: `apps/web/src/football/save.ts`, `apps/web/src/football/sound.ts`
- Modify: `apps/web/src/football/Screen.tsx`, `football.css`
- Test: `apps/web/test/football.test.ts`, `apps/web/e2e/football.spec.ts`

**Interfaces — Produces:**

```ts
export const FOOTBALL_KEY = "nha-choi:football:v1";
export interface FootballSave { wins: [number, number, number]; cupStage: 0 | 1 | 2; cups: number }
export function readSave(): FootballSave;
export function recordResult(save: FootballSave, mode: "friendly" | "cup", index: 0 | 1 | 2, won: boolean): { save: FootballSave; saved: boolean };
export type Cue = "kick" | "bounce" | "tackle" | "save" | "light" | "goal" | "conceded" | "whistle";
export type Heard = Pick<Match, "counts" | "score" | "phase">;
export function cues(before: Heard, after: Heard): Cue[];
export function createFootballSound(muted: boolean): FootballSound | null;  // cùng dạng DeliverySound
```

- [ ] **Step 1: Viết test thất bại**

```ts
it("thắng trận cúp thì sang trận sau, thắng trận ba thì cúp +1 và cupStage về 0")
it("thua trận cúp thì giữ nguyên cupStage")
it.each(["{", "null", "[]", '{"wins":[-1,"a",1e99],"cupStage":9,"cups":-2}'])("bản lưu hỏng %s trở về giá trị an toàn")
it("trình duyệt chặn lưu thì vẫn trả tiến độ mới, saved là false")
it("mỗi sự kiện phát đúng một tiếng, ghi bàn và thủng lưới khác tiếng")
```

E2E: màn Cúp hiện ba đối thủ và mở đúng trận theo bản lưu đặt sẵn. Tắt tiếng được nhớ sau khi tải lại. Âm thanh dừng khi tạm nghỉ.

- [ ] **Step 2: Chạy, xác nhận thất bại**
- [ ] **Step 3: Hiện thực** — theo `delivery/save.ts` và `delivery/sound.ts`. Tiếng đèn tăng cao độ theo số đèn, thang ngũ cung. Tiếng khán giả là nhiễu lọc, lớn dần theo số đèn của đội có bóng.
- [ ] **Step 4: Hoàn thiện màn hình**

- Màn mở đầu có hai lựa chọn: Giao hữu và Cúp Phố Đèn.
- Câu giới thiệu: `Chuyền bóng để thắp đèn lồng. Càng nhiều đèn, cú sút càng hiểm. Mất bóng thì đèn tắt.`
- Trận đầu tiên trên thiết bị (chưa có trận thắng nào) hiện ba nhắc nhở ngắn, mỗi câu một lần: chuyền bóng, giữ nút sút, cướp bóng.
- Màn kết quả có tỉ số, câu tóm tắt và nút `Trận tiếp` hoặc `Đá lại`. Không lưu được thì báo như Giao Hàng Phố Đèn.

- [ ] **Step 5: Chạy lại** — unit test, e2e, typecheck, lint. Expected: PASS.
- [ ] **Step 6: Commit** — `git add apps/web && git commit -m "feat(web): add football cup, progress and sound"`

---

### Task 6: Đưa lên trang chủ và nghiệm thu

**Files:**
- Create: `apps/web/public/football/cover.jpg` (960×600, dưới 200 KB, chụp từ chính game)
- Modify: `apps/web/src/components/GameArt.tsx`, `game-art.css`, `apps/web/src/screens/Home.tsx`, `apps/web/src/App.tsx`, `README.md`
- Test: `apps/web/e2e/football.spec.ts`

**Interfaces**
- Consumes: page `football` ở Task 4.
- Produces: prop `onFootball: () => void` của `Home`, `GameArtId` thêm `"football"`.

- [ ] **Step 1: Viết e2e thất bại**

```ts
test("mở từ ô trên trang chủ bằng nút 'Chơi Sân Bóng Đèn Lồng'")
test("offline sau lần tải đầu: mở game và vào trận được ở 390×844")   // theo bài offline của delivery.spec.ts
```

- [ ] **Step 2: Chạy, xác nhận thất bại**
- [ ] **Step 3: Hiện thực**

- `gameTiles.football = { size: "large", photo: true }`, đặt đầu danh sách.
- Mục game: thể loại `Bóng đá 3D`, mô tả `Chuyền bóng thắp đèn lồng rồi tung cú sút trong trận 5 đấu 5.`
- Thêm `.game-art-football` và `.hero-theme-football` theo mẫu delivery. Truyền `onFootball` từ `App.tsx`.
- README thêm một đoạn: cách chơi, phím, chế độ, nơi đặt luật.

- [ ] **Step 4: Kiểm tra toàn bộ**

Run: `npm test && npm run typecheck && npm run lint && npm run test:e2e -- --project=chromium`
Expected: PASS. `mosaic.test.ts` và `home.spec.ts` phải qua mà không sửa. Nếu một bài cũ hỏng, chạy riêng bài đó trên `origin/main` trước khi kết luận là do thay đổi này.

- [ ] **Step 5: Tự xem trên trình duyệt** — trang chủ và trận đấu ở 1440px, 390×844 và 844×390. Đá hết một trận Dễ, xem console không có lỗi.
- [ ] **Step 6: Commit** — `git add apps/web README.md && git commit -m "feat(web): add Sân Bóng Đèn Lồng to the home page"`

Đẩy nhánh, mở PR và phát hành chỉ làm khi người dùng yêu cầu.
