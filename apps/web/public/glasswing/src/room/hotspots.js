// The single frame's hit regions, hover verbs and the chain transition each click sets off.
import { ROOM } from '../config.js';
import { OBSERVATIONS, TOASTS } from '../story.js';
import { observeClue, snipNightshadeVine, waterMoonpetal, takeMoonpetalKey, setToast } from '../puzzle-chain.js';
import { pointInRect } from '../util.js';
/** Hit-tested top to bottom: foreground things before the large ones. */
export const ROOM_HOTSPOTS = [
  { id: 'urn', rect: ROOM.hotspots.urn }, { id: 'lockbox', rect: ROOM.hotspots.lockbox }, { id: 'tag', rect: ROOM.hotspots.tag },
  { id: 'rose', rect: ROOM.hotspots.rose }, { id: 'gate', rect: ROOM.hotspots.gate }, { id: 'fanlight', rect: ROOM.hotspots.fanlight },
  { id: 'frames', rect: ROOM.hotspots.frames }, { id: 'cabinet', rect: ROOM.hotspots.cabinet },
];
export const hotspotById = (id) => ROOM_HOTSPOTS.find((e) => e.id === id) ?? null;
export function hotspotAt(x, y) { for (const e of ROOM_HOTSPOTS) if (pointInRect(x, y, e.rect)) return e.id; return null; }
export function hotspotLabel(id) {
  return { urn: 'Chậu hoa trăng', lockbox: 'Tủ dụng cụ', tag: 'Thẻ treo', rose: 'Cửa hoa hồng', gate: 'Cổng trăng', fanlight: 'Ô cửa trăng', frames: 'Khung hoa ép', cabinet: 'Tủ hạt giống' }[id] ?? '';
}
/** The tooltip line: object name and what a click will do right now. */
export function hoverVerbFor(state, id) {
  const sel = state.selectedItem, u = state.urn, g = state.moonGate;
  if (id === 'urn') {
    if (sel === 'watering_can') return 'Chậu hoa trăng · tưới nụ hoa khô';
    if (sel) return 'Chậu hoa trăng · vật này không phù hợp';
    if (u.bloomed && !u.keyTaken) return 'Chậu hoa trăng · lấy chìa khóa trong nhụy';
    if (u.bloomed) return 'Chậu hoa trăng · đã nở';
    return u.watered ? 'Chậu hoa trăng · đang hút nước…' : 'Chậu hoa trăng · nụ khô héo';
  }
  if (id === 'lockbox') return sel ? 'Tủ dụng cụ · cất vật phẩm trước' : state.keypad.solved ? 'Tủ dụng cụ · đã mở (đã lấy kéo)' : 'Tủ dụng cụ · mã ba chữ số';
  if (id === 'tag') return 'Thẻ treo · đọc thẻ';
  if (id === 'rose') return 'Cửa hoa hồng · quan sát vòng đời bướm';
  if (id === 'fanlight') return 'Ô cửa trăng · ba vầng trăng đếm sao';
  if (id === 'frames') return 'Khung hoa ép · lá, nụ, hoa';
  if (id === 'cabinet') {
    if (!state.vineCut) return sel === 'shears' ? 'Dây leo gai · cắt bằng kéo' : 'Tủ hạt giống · bị dây leo quấn';
    if (sel) return 'Tủ hạt giống · cất vật phẩm trước';
    return state.seedDial.solved ? 'Tủ hạt giống · đã mở (đã lấy bình)' : 'Tủ hạt giống · LÁ · NỤ · BLOOM dial';
  }
  if (id === 'gate') {
    if (sel === 'moonpetal_key' && !g.socketed) return 'Cổng trăng · gắn chìa khóa hoa trăng';
    if (g.unlocked) return 'Cổng kính · đã mở ra vườn đêm';
    return 'Cổng trăng · xoay trăng đến giờ bướm thức';
  }
  return '';
}
/** Runs the one click on a hotspot; returns the event name for sound and zoom handling. */
export function activateHotspot(state, id) {
  if (id === 'urn') {
    if (state.selectedItem === 'watering_can') { const r = waterMoonpetal(state); return { event: r.event, result: r }; }
    if (state.selectedItem) { setToast(state, TOASTS.urnWrongItem, 'info'); return { event: 'urn:refuse' }; }
    if (state.urn.bloomed && !state.urn.keyTaken) { const r = takeMoonpetalKey(state); return { event: r.event, result: r }; }
    if (state.urn.bloomed || state.urn.watered) { setToast(state, state.urn.bloomed ? TOASTS.urnIdle : TOASTS.urnAlreadyWatered, 'info'); return { event: 'urn:idle' }; }
    const obs = observeClue(state, 'urnDry');
    setToast(state, OBSERVATIONS.urnDry.note, 'info');
    return { event: 'observe:urnDry', added: obs.added };
  }
  if (id === 'lockbox') return { event: 'zoom:keypad', zoom: 'keypad' };
  if (id === 'tag') { const obs = observeClue(state, 'tag'); setToast(state, TOASTS.tagRead, 'info'); return { event: 'observe:tag', added: obs.added }; }
  if (id === 'fanlight' || id === 'frames' || id === 'rose') {
    const obs = observeClue(state, id);
    const msg = { fanlight: TOASTS.fanlightNew, frames: TOASTS.framesNew, rose: TOASTS.roseNew }[id];
    setToast(state, obs.added ? msg : OBSERVATIONS[id].note, 'info');
    return { event: `zoom:${id}`, zoom: id, added: obs.added };
  }
  if (id === 'cabinet') {
    if (!state.vineCut) {
      if (state.selectedItem === 'shears') { const r = snipNightshadeVine(state); return { event: r.event, result: r }; }
      setToast(state, TOASTS.vineRefuse, 'info');
      return { event: 'vine:refuse' };
    }
    return { event: 'zoom:dial', zoom: 'dial' };
  }
  if (id === 'gate') return { event: 'zoom:moon-gate', zoom: 'moon-gate' };
  return { event: 'none' };
}
export function hudButtonAt(x, y) { for (const b of ROOM.hudButtons) if (pointInRect(x, y, b)) return b.id; return null; }
