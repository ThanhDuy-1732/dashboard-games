import { questInfo } from './quests.js';
export function npcLines(g,npc){
  const k=npc.key;
  if(k==='maren'){
    const q=questInfo(g,'ember');
    if(q.phase==='lit')return['Tháp Lửa sáng lại rồi. Aurel, cháu có đôi tay của người thắp đèn.','Đường phía đông qua Đồng Đèn Lồng tới Rừng Thì Thầm. Hãy đánh thức Tháp Rễ ở đó.'];
    if(!g.quests.talked.maren)return['Aurel! Mặt trời đã lặn dưới rìa thế giới, hoàng hôn dài phủ xuống rồi. Giờ chúng ta chỉ còn trông vào các tháp đèn.','Hãy đánh thức Tháp Lửa trên đồi. Có ba cành mồi lửa quanh đây: một ở phía tây, qua cầu gỗ; một ở hàng rào cây; một gần cối xay gió phía đông.','Nhặt đủ ba cành, mang tới tháp rồi thắp bằng gậy đèn của cháu.'];
    return[`Cháu đã nhặt ${q.count}/3 cành mồi lửa. Một cành ở phía tây cầu gỗ, một ở hàng rào cây, một ở gần cối xay gió.`,'Mang đủ lên Tháp Lửa trên đồi rồi chạm đèn vào chậu lửa.'];
  }
  if(k==='fennel'){
    const q=questInfo(g,'root');
    if(q.phase==='lit')return['Hu hu... Cây Cổ Thụ lại hát rồi. Đêm nay cả khu rừng như cao thêm một chút.','Qua Cầu Dây Chuông ở phía đông là tới Hồ Gương. Nhớ tử tế với lão Pike nhé.'];
    if(!g.quests.talked.fennel)return['Hu! Một người thắp đèn, mà đèn vẫn còn ấm. Tháp Rễ đã im tiếng. Cây Cổ Thụ chỉ thức dậy khi cả ba chuông gió cùng ngân.','Chuông treo trên cành cao. Hãy leo thang ở thân cây, nhảy qua các cành lớn và chạm đèn vào từng chuông. Giữ nút nhảy khi đang rơi để lượn bằng áo choàng diều.','Rung đủ ba chuông rồi thắp Tháp Rễ ở bãi trống phía đông gốc cây.'];
    return[`Một chuông ở trên cành có thang, một ở cao phía bên phải, một ở cành bên trái. (Đã rung ${q.count}/3.)`,'Leo thang ở thân cây, chạm vào từng chuông rồi thắp Tháp Rễ ở bãi trống phía đông.'];
  }
  if(k==='pike'){
    const q=questInfo(g,'tide');
    if(q.phase==='lit')return['Khẹc khẹc... ánh Tháp Triều soi tới tận bãi sậy đằng xa. Chèo khá lắm.','Vách Cầu Mây dựng lên từ bờ đông. Hãy tìm Wren ở chân bậc thang dài.'];
    if(!g.quests.talked.pike)return['Khẹc. Hồ Gương nuốt mất bầu trời, đèn trên hồ cũng tắt cả. Thuyền sậy của ta buộc ở bến, cứ lấy mà chèo.','Thắp ba phao đèn ngoài hồ, rồi lên đảo nhỏ rung Chuông Triều. Làm vậy thì Tháp Triều ở bờ đông sẽ thức.','Ra bến để lên thuyền, chèo sang trái hoặc phải. Tới bến khác thì bước lên bờ.'];
    return['Thuyền đấy, cứ dùng. Lên thuyền ở bến rồi chèo qua ba phao đèn.',`Sau đó lên đảo nhỏ rung Chuông Triều. (Đã thắp ${q.count}/3 phao.)`];
  }
  const q=questInfo(g,'gale');
  if(q.phase==='lit')return['Bạn bắt được mảnh sao chỉ với áo choàng diều và cây đèn! Tháp Gió đang cháy rực trên đỉnh kìa.','Xuống bậc thang phía đông là tới Đồi Sao Rơi. Tháp Bình Minh chỉ thức khi bốn tháp kia đều sáng.'];
  if(!g.quests.talked.wren)return['Ồ! Có khách lên vách đá. Thấu kính ở đài quan sát mờ rồi, Tháp Gió cũng tắt theo.','Ba mảnh sao rơi xuống đây: một ở bậc đá đầu tiên, một lơ lửng trên khe vực, một ở cạnh đài quan sát. Hãy leo thang, nhảy lên và giữ nút nhảy để lượn.','Bắt đủ ba mảnh, gắn vào Cỗ Máy Sao cạnh đài quan sát rồi thắp Tháp Gió trên đỉnh.'];
  return[`Một mảnh ở bậc đá đầu tiên, một trên khe vực (nhảy từ bậc thứ hai rồi lượn), một cạnh đài quan sát. (Đã bắt ${q.count}/3.)`,'Đủ ba mảnh thì gắn vào Cỗ Máy Sao, rồi thắp Tháp Gió trên đỉnh.'];
}
export function openDialogue(g,spec){
  if(g.dialogue)return;
  g.dialogue={title:spec.title,role:spec.role||'',lines:spec.lines,page:0,kind:spec.kind||'npc',key:spec.key||null,t:0};
  g.audio.sfx('talk');
}
export function openNpcDialogue(g,npc){openDialogue(g,{title:npc.name,role:npc.role,lines:npcLines(g,npc),kind:'npc',key:npc.key});}
export function openFlavor(g,kind,title,lines,key=null){openDialogue(g,{title,role:kind==='stone'?'Bia đá cổ':'Biển ven đường',lines,kind,key});}
export function advanceDialogue(g){
  const d=g.dialogue;if(!d)return;
  if(d.page<d.lines.length-1){d.page++;d.t=0;g.audio.sfx('talk');return;}
  if(d.kind==='stone'&&d.key){g.collected.lore[d.key]=true;g.toast('Đã ghi nhớ bia đá','teal');}
  g.dialogue=null;
  if(d.kind==='npc'&&d.key){
    const fresh=!g.quests.talked[d.key];g.quests.talked[d.key]=true;
    if(fresh){g.toast(`Nhiệm vụ: ${questInfo(g,{maren:'ember',fennel:'root',pike:'tide',wren:'gale'}[d.key]).title}`,'gold');g.audio.sfx('quest');}
  }
}
