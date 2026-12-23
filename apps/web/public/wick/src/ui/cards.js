// The paper card that lands when something is dug up, and the choice an ember brings.
import { OIL } from '../config.js';
import { sketchCanvas } from '../render/sketches.js';

/** Shows a find. `onDone(burn)` runs once, with burn true when the player burns the ember for oil. */
export function showDiscovery(card, find, onDone) {
  const title = document.createElement('h2');
  title.textContent = find.name;
  const note = document.createElement('p');
  note.textContent = find.note;
  const gain = document.createElement('p');
  gain.className = 'gain';
  gain.textContent = find.gain;
  const choices = document.createElement('div');
  choices.className = 'choices';

  const choose = (text, burn, quiet) => {
    const button = document.createElement('button');
    button.textContent = text;
    button.className = quiet ? 'quiet' : '';
    button.onclick = () => {
      card.hidden = true;
      onDone(burn);
    };
    choices.append(button);
    return button;
  };
  const keep = choose(find.effect === 'ember' ? 'Mang về sao' : 'Ghi nhật ký', false, false);
  if (find.effect === 'ember') choose(`Đốt lấy ${OIL.burnedEmber} dầu`, true, true);
  card.replaceChildren(sketchCanvas(find.art, 160), title, note, gain, choices);
  card.hidden = false;
  return keep;
}
