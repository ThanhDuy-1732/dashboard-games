// Everything worth finding. `at` is how far along the ground it is buried (0 = beside the lander).
// `effect` is what the find does to the rest of the voyage; `gain` says so in the log.

export const DISCOVERIES = [
  { id: 'marrow-ember', world: 'marrow', at: 1500, art: 'ember', name: 'Tàn lửa trong xương', effect: 'ember',
    note: 'Tàn lửa từng sưởi ấm một người khổng lồ đã khuất.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'marrow-seep', world: 'marrow', at: -620, art: 'seep', name: 'Mạch dầu cát', effect: 'oil',
    note: 'Dầu đèn cổ dưới cồn cát thứ ba.', gain: '+45 dầu' },
  { id: 'marrow-sextant', world: 'marrow', at: -1500, art: 'sextant', name: "Kính lục phân của góa phụ", effect: 'reveal:keeper',
    note: 'Vẫn hướng về con tàu chưa từng trở về.', gain: 'Đã hiện tàu Ninth Keeper trên bản đồ' },

  { id: 'vell-ember', world: 'vell', at: -1450, art: 'ember', name: 'Tàn lửa chìm', effect: 'ember',
    note: 'Chín cơn bão xoay quanh mà chưa thể chạm tới.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'vell-veil', world: 'vell', at: 1250, art: 'veil', name: 'Màn kính rong', effect: 'upgrade:veil',
    note: 'Được dệt bởi sóng triều, lửa trượt qua nó.', gain: 'Tàu chịu nhiệt, mở khóa Cinderpan' },
  { id: 'vell-chimes', world: 'vell', at: 520, art: 'chimes', name: 'Chuông thủy triều', effect: 'days',
    note: 'Chúng đo thời gian tốt hơn đồng hồ.', gain: 'Sao Bấc sáng thêm 8 ngày' },

  { id: 'harrow-ember', world: 'harrow', at: 1380, art: 'ember', name: 'Tàn lửa trong mang', effect: 'ember',
    note: 'Những cây nấm mọc hướng về tàn lửa.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'harrow-lung', world: 'harrow', at: -900, art: 'lung', name: 'Phổi bào tử', effect: 'upgrade:lung',
    note: 'Luồng khí mạnh vừa đủ để nâng xe.', gain: 'Xe thăm dò dùng một nửa lượng dầu khi nhảy' },
  { id: 'harrow-seep', world: 'harrow', at: 560, art: 'seep', name: 'Máy ép rêu', effect: 'oil',
    note: 'Ép rêu sườn đồi đủ dầu thắp đèn.', gain: '+45 dầu' },

  { id: 'tolly-ember', world: 'tolly', at: -1500, art: 'ember', name: 'Tàn lửa dưới kính', effect: 'ember',
    note: 'Băng giữ lửa cháy bằng cách không chạm vào nó.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'tolly-chart', world: 'tolly', at: 1420, art: 'chart', name: 'Tinh đồ khắc đá', effect: 'reveal:hush',
    note: 'Một thế giới được vẽ trong bóng tối.', gain: 'Đã hiện The Hush trên bản đồ' },
  { id: 'tolly-tank', world: 'tolly', at: -560, art: 'tank', name: 'Bình của thợ chuông', effect: 'upgrade:tank',
    note: 'Đúc để giữ âm vang, cũng giữ được dầu.', gain: 'Bình chứa tăng lên 150 dầu' },

  { id: 'sunder-ember', world: 'sunder', at: 1480, art: 'ember', name: 'Tàn lửa của vết vỡ', effect: 'ember',
    note: 'Có lẽ thế giới vỡ ra để thả tàn lửa.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'sunder-lamp', world: 'sunder', at: -1250, art: 'lamp', name: 'Đèn lạnh', effect: 'upgrade:lamp',
    note: 'Ánh sáng của nó không thể bị bóng tối nuốt.', gain: 'Tàu có thể đáp xuống The Hush' },
  { id: 'sunder-choir', world: 'sunder', at: 600, art: 'crystal', name: 'Dàn hợp xướng pha lê', effect: 'days',
    note: 'Ngân đúng nốt, thời gian chậm lại.', gain: 'Sao Bấc sáng thêm 8 ngày' },

  { id: 'cinderpan-ember', world: 'cinderpan', at: -1400, art: 'ember', name: 'Tàn lửa trong chảo', effect: 'ember',
    note: 'Thứ nóng nhất nơi đây, cũng là thứ dịu dàng nhất.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'cinderpan-bellows', world: 'cinderpan', at: 1150, art: 'bellows', name: 'Trái tim ống bễ', effect: 'upgrade:bellows',
    note: 'Nó đập hai nhịp khi được nhấc lên.', gain: 'Lực đẩy tàu tăng một phần ba' },
  { id: 'cinderpan-seep', world: 'cinderpan', at: -520, art: 'seep', name: 'Suối đen', effect: 'oil',
    note: 'Nóng sôi nhưng rất đáng giá.', gain: '+45 dầu' },

  { id: 'hush-ember', world: 'hush', at: 1500, art: 'ember', name: 'Tàn lửa đầu tiên', effect: 'ember',
    note: 'Mọi tàn lửa đều được thắp từ đây.', gain: '+1 tàn lửa cho Sao Bấc' },
  { id: 'hush-door', world: 'hush', at: -1300, art: 'door', name: 'Cánh cửa không nhà', effect: 'days',
    note: 'Tôi gõ cửa. Đâu đó, một ngọn nến được chăm sóc.', gain: 'Sao Bấc sáng thêm 8 ngày' },
  { id: 'hush-seep', world: 'hush', at: 620, art: 'seep', name: 'Dầu tĩnh lặng', effect: 'oil',
    note: 'Tối đến mức chỉ thấy khi rơi vào.', gain: '+45 dầu' },

  { id: 'keeper-ear', world: 'keeper', at: 0, art: 'wreck', name: "Tai nghe Ninth Keeper", effect: 'upgrade:ear',
    note: 'Máy quét vẫn lắng nghe, giờ nó nghe cho tôi.', gain: 'Tầm quét gần gấp đôi' },
];

export const discoveryById = Object.fromEntries(DISCOVERIES.map((d) => [d.id, d]));
export const discoveriesOn = (worldId) => DISCOVERIES.filter((d) => d.world === worldId);
