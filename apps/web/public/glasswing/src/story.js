export const TITLE_COPY = {
  wordmarkTop: 'BÍ ẨN', wordmarkBottom: 'NHÀ KÍNH', subtitle: 'Thoát khỏi nhà kính lúc nửa đêm',
  tagline: 'Ba ổ khóa. Một căn phòng. Manh mối ở ngay trước mắt.', start: 'Bước vào', bestPrefix: 'Kỷ lục',
  bestNone: 'Kỷ lục: — · lập thành tích đầu tiên', muteHint: 'M · âm thanh', credits: 'Nhà kính cô Wren · chỉ mở đến lúc trăng lặn',
};
export const HOW_TO_CARDS = [
  { key: 'look', title: 'QUAN SÁT', body: 'Chạm vào các đồ vật để tìm manh mối.' },
  { key: 'solve', title: 'GIẢI ĐỐ', body: 'Ba ổ khóa. Dùng chuột, cảm ứng hoặc bàn phím.' },
  { key: 'hint', title: 'GỢI Ý', body: 'Đèn gợi ý sáng khi bạn bí đường trong 45 giây.' },
];
export const OBSERVATIONS = {
  fanlight: { order: 0, title: 'Ô CỬA TRĂNG', journalTitle: 'Ô CỬA TRĂNG', journalText: 'khuyết 3★ · bán nguyệt 6★ · tròn 2★', zoomTitle: 'Ô cửa trăng', zoomSub: 'Ba vầng trăng đếm sao, từ trái sang phải.', note: 'Trăng khuyết 3★ · bán nguyệt 6★ · trăng tròn 2★.' },
  frames: { order: 1, title: 'KHUNG HOA ÉP', journalTitle: 'KHUNG HOA ÉP', journalText: 'lá 4 · nụ 2 · hoa 7', zoomTitle: 'Khung hoa ép', zoomSub: 'Ba mẫu hoa lá do cô Wren ép khô.', note: 'Khung hoa ép: lá 4 · nụ 2 · hoa 7.' },
  rose: { order: 2, title: 'CỬA HOA HỒNG', journalTitle: 'CỬA HOA HỒNG', journalText: 'trứng·non → sâu·khuyết → nhộng·bán nguyệt → bướm·TRÒN', zoomTitle: 'Cửa sổ hoa hồng', zoomSub: 'Vòng đời bướm đêm trong bốn ô kính.', note: 'Trứng → trăng non; sâu → trăng khuyết; nhộng → bán nguyệt; bướm → trăng tròn.' },
  tag: { order: 3, title: 'THẺ TREO', journalTitle: 'THẺ TREO', journalText: '“Hoa trăng uống nước lúc nửa đêm.”', zoomTitle: 'Thẻ treo', zoomSub: 'Chữ viết tay của cô Wren.', note: 'Thẻ treo: “Hoa trăng uống nước lúc nửa đêm.”' },
  urnDry: { order: 4, title: 'CHẬU HOA TRĂNG', journalTitle: 'CHẬU HOA TRĂNG', journalText: 'Nụ khép chặt, đất khô nứt nẻ.', zoomTitle: 'Chậu hoa trăng', zoomSub: 'Nụ hoa khô héo.', note: 'Nụ hoa trăng khép chặt, đất khô nứt nẻ.' },
};
export const JOURNAL_ORDER = ['fanlight', 'frames', 'rose', 'tag', 'urnDry'];
export const TOASTS = {
  welcome: 'Nhà kính đã đóng kín. Còn 12 phút trước khi trăng lặn.',
  fanlightNew: 'Ô cửa trăng: khuyết 3★ · bán nguyệt 6★ · tròn 2★.', framesNew: 'Khung hoa ép: lá 4 · nụ 2 · hoa 7.',
  roseNew: 'Cửa hoa hồng kể vòng đời bướm đêm, từ trứng đến bướm.', tagRead: 'Thẻ treo: “Hoa trăng uống nước lúc nửa đêm.”',
  urnAlreadyWatered: 'Hoa trăng rung nhẹ, đang hút nước…', urnIdle: 'Nhụy hoa trăng phát sáng, giờ đã trống.',
  keypadOpen: 'Tủ dụng cụ mở. Bạn tìm được kéo cắt tỉa.', keypadWrong: 'Tủ vẫn khóa.', keypadShort: 'Nhập ba chữ số rồi nhấn ✓.', keypadOpenedAgain: 'Tủ dụng cụ đã mở.',
  vineRefuse: 'Dây leo gai quấn chặt tủ. Kéo tay chỉ khiến nó rối thêm.', vineCut: 'Dây leo rơi xuống. Khóa xoay đã lộ ra.',
  dialWrong: 'Chốt vẫn khóa.', dialOpen: 'Bạn tìm được bình tưới bằng đồng.', dialOpenedAgain: 'Tủ hạt giống đã mở.',
  pourPour: 'Nước bạc chảy xuống chậu. Đất khô hút nước.', bloom: 'Hoa trăng nở, có vật gì trong nhụy.', keyTaken: 'Chìa khóa hoa trăng lạnh như ánh trăng.', keyNotReady: 'Nụ hoa vẫn chưa nở.', urnWrongItem: 'Hoa trăng khát nước, vật này không phù hợp.',
  gateHollow: 'Giữa vòng trăng có một khe hình lưỡi liềm.', gateDormant: 'Vòng trăng chưa thể xoay khi chưa gắn chìa khóa.', gateNeedKeySelected: 'Chọn chìa khóa hoa trăng (ô 3), rồi chạm khe khóa.',
  gateSocketed: 'Chìa khóa đã khớp khe. Cổng trăng thức giấc.', gateWrongPhase: 'Cổng rung lên nhưng vẫn khóa. Chưa đến giờ của bướm đêm.', gateReady: 'Cổng trăng ngân lên. Trăng đã tròn, hãy kéo tay nắm.', gateOpened: 'Cổng kính mở ra khu vườn đêm.',
  hintAsleep: 'Đèn chưa sáng. Hãy thử khám phá thêm.', hintZoom: 'Đóng ổ khóa rồi mới hỏi đèn.', muted: 'Đã tắt tiếng.', unmuted: 'Đã bật tiếng.', paused: 'Tạm dừng. Trăng đang chờ.',
};
export const HINT_LADDER = [
  ['Ô cửa phía trên tường kính đếm sao. Ba vầng trăng, ba con số.', 'Trăng khuyết 3 sao, bán nguyệt 6, tròn 2, từ trái sang phải.', 'Nhập 362 vào tủ dụng cụ rồi nhấn ✓.'],
  ['Thép sắc rất hữu ích trong vườn.', 'Chọn kéo (ô 1) và cắt dây leo trên tủ hạt giống.', 'Chạm kéo rồi chạm dây leo.'],
  ['Ba khung hoa ép lưu ba con số.', 'Lá 4, nụ 2, hoa 7. Xoay ba vòng theo thứ tự đó.', 'Đặt khóa xoay thành 4-2-7 rồi xoay tay nắm.'],
  ['Một bình tưới và một nụ hoa khát nước.', 'Chọn bình tưới (ô 2) để tưới chậu hoa trăng.', 'Chạm bình tưới, chạm chậu hoa, đợi nở rồi lấy chìa khóa trong nhụy.'],
  ['Cửa hoa hồng kể vòng đời bướm đêm.', 'Cổng trăng cần vầng trăng ứng với bướm trưởng thành.', 'Chọn chìa khóa (ô 3), gắn vào khe rồi xoay vòng đến trăng tròn.'],
  ['Nhìn vầng trăng phía sau bướm trưởng thành.', 'Bướm thức giấc khi trăng tròn, bốn bước sau trăng non.', 'Xoay đến TRĂNG TRÒN dưới kim chỉ rồi kéo tay nắm.'],
];
export const HINT_TITLES = ['Một gợi ý từ ngọn đèn', 'Một gợi ý rõ hơn', 'Ngọn đèn thì thầm đáp án'];
export const WIN_COPY = { announce: 'Bạn đã thoát khỏi nhà kính.', subline: 'Bướm thức giấc. Trăng tròn mở lối vào khu vườn.', statLabels: ['THỜI GIAN', 'GỢI Ý', 'LẦN SAI'], checks: ['Thoát trước khi trăng lặn', 'Không cần gợi ý', 'Không sai lần nào'], newBest: 'KỶ LỤC MỚI', playAgain: 'Chơi lại', title: 'Trang đầu', keyHints: 'Enter / R chơi lại · T / Esc về trang đầu' };
export const LOSE_COPY = { headline: 'Trăng lặn', lines: ['Cánh hoa khép lại và nhà kính chìm vào giấc ngủ.', 'Trăng sẽ lại lên.'], tryAgain: 'Thử lại', title: 'Trang đầu', keyHints: 'Enter / R thử lại · T / Esc về trang đầu', announce: 'Trăng đã lặn. Nhà kính chìm vào giấc ngủ.' };
export const PAUSE_COPY = { headline: 'Tạm dừng', subline: 'Trăng đang chờ.', resume: 'Tiếp tục', restart: 'Chơi lại', title: 'Trang đầu', keys: 'Enter / P tiếp tục · R chơi lại · T trang đầu' };
export const NOTES_COPY = { title: 'Sổ ghi chép của cô Wren', sub: 'Tất cả manh mối đã phát hiện trong nhà kính.', close: 'N hoặc Esc để đóng' };
export const ZOOM_COPY = {
  keypadTitle: 'Tủ dụng cụ', keypadSub: 'Ba chữ số mở tủ khóa đồng.', keypadHint: 'Chạm hoặc nhập 0–9 · Backspace xóa · Enter mở · Esc đóng', keypadIdle: 'Nhập ba chữ số.', keypadSolved: 'Đã mở, bạn có kéo cắt tỉa.', keypadWrong: 'Tủ vẫn khóa.',
  dialTitle: 'Tủ hạt giống', dialSub: 'Lá, nụ và hoa — xoay mỗi vòng tới số tương ứng.', dialClueTitle: 'THEO CÁC KHUNG HOA ÉP', dialHandle: 'Xoay tay nắm', dialSolved: 'Đã mở, bạn có bình tưới.', dialHint: 'Chạm ◀ ▶ hoặc cuộn · 1 2 3 chọn vòng · ← → xoay · Enter mở · Esc đóng',
  gateTitle: 'Cổng trăng', gateSub: 'XOAY VẦNG TRĂNG ĐẾN GIỜ BƯỚM THỨC', handle: 'Kéo tay nắm', gateHint: 'Chạm biểu tượng hoặc ← → xoay · Enter kéo · Space gắn chìa · Esc đóng', gateLocked: 'Vòng trăng cần chìa khóa để hoạt động.',
};
export const HUD_COPY = {
  wordmark: 'BÍ ẨN NHÀ KÍNH', wordmarkSmall: 'NHÀ KÍNH NỬA ĐÊM', moonset: 'TRĂNG LẶN', hintAsleep: 'Đèn gợi ý đang ngủ. Hãy khám phá thêm.', hintAwake: 'Đèn gợi ý đã sáng. Chạm hoặc nhấn H.',
  notes: 'Ghi chép (N)', muteOn: 'Tắt tiếng (M)', muteOff: 'Bật tiếng (M)', inventoryTitle: 'VẬT PHẨM', inventoryHint: '1–6 chọn · Esc bỏ', journalEmpty: 'GHI CHÉP — chạm đồ vật để thu thập manh mối.',
};
