// The WebGL layer under the game: nebula, planets and the Wick, painted by the shaders.
import { BODY_FRAGMENT, QUAD_VERTEX, SKY_FRAGMENT } from './shaders.js';

const KINDS = { star: 0, lava: 1, bone: 2, ocean: 3, gas: 4, moss: 5, ice: 6, shard: 7, hush: 8 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function buildProgram(gl, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, QUAD_VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n'));
  }
  const at = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

/** Returns null when the browser has no WebGL 2; the game then says so instead of starting. */
function createWebglSkyglass(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const sky = buildProgram(gl, SKY_FRAGMENT);
  const body = buildProgram(gl, BODY_FRAGMENT);
  gl.bindVertexArray(gl.createVertexArray());
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let width = 1;
  let height = 1;

  function resize(w, h) {
    width = w;
    height = h;
    const sharp = Math.min(window.devicePixelRatio || 1, matchMedia("(pointer: coarse), (max-width: 700px)").matches ? 1 : 1.5);
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  /** `scene`: { drift, glow, time, life, zoom, ground? } in screen pixels. */
  function drawSky(scene) {
    const sharp = canvas.width / width;
    gl.disable(gl.BLEND);
    gl.useProgram(sky.program);
    gl.uniform2f(sky.at.u_screen, canvas.width, canvas.height);
    gl.uniform4f(sky.at.u_rect, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height), 1);
    gl.uniform2f(sky.at.u_drift, scene.drift.x, scene.drift.y);
    gl.uniform2f(sky.at.u_glow, scene.glow.x * sharp, scene.glow.y * sharp);
    gl.uniform1f(sky.at.u_time, scene.time);
    gl.uniform1f(sky.at.u_life, scene.life);
    gl.uniform1f(sky.at.u_zoom, scene.zoom ?? 1);
    gl.uniform1f(sky.at.u_ground, scene.ground ? 1 : 0);
    gl.uniform3fv(sky.at.u_top, rgb(scene.ground?.top ?? '#000000'));
    gl.uniform3fv(sky.at.u_low, rgb(scene.ground?.low ?? '#000000'));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
  }

  /** One planet (or the Wick) centred at x, y with the given radius, lit from `light`. */
  function drawBody({ x, y, radius, kind, colors, seed = 1, light = { x: 0, y: -1 }, time = 0, life = 1 }) {
    const sharp = canvas.width / width;
    const reach = kind === 'star' ? 4 : kind === 'gas' ? 2.05 : 1.45;
    const r = radius * sharp;
    if (x + radius * reach < 0 || y + radius * reach < 0 || x - radius * reach > width || y - radius * reach > height) return;
    gl.useProgram(body.program);
    gl.uniform2f(body.at.u_screen, canvas.width, canvas.height);
    gl.uniform4f(body.at.u_rect, x * sharp, y * sharp, r, reach);
    gl.uniform1i(body.at.u_kind, KINDS[kind]);
    gl.uniform1f(body.at.u_time, time);
    gl.uniform1f(body.at.u_seed, seed);
    gl.uniform1f(body.at.u_life, life);
    gl.uniform1f(body.at.u_size, r);
    gl.uniform1f(body.at.u_ring, kind === 'gas' ? 1 : 0);
    gl.uniform2f(body.at.u_light, light.x, -light.y);
    const [c1, c2, c3] = colors ?? ['#ffffff', '#ffffff', '#ffffff'];
    gl.uniform3fv(body.at.u_c1, rgb(c1));
    gl.uniform3fv(body.at.u_c2, rgb(c2));
    gl.uniform3fv(body.at.u_c3, rgb(c3));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return { resize, drawSky, drawBody };
}

// Gameplay only needs these drawing calls; devices without WebGL retain the chart and flight.
export function createSkyglass(canvas) {
  try {
    const sky = createWebglSkyglass(canvas);
    if (sky) return sky;
  } catch { /* A failed shader or unavailable WebGL uses the 2D sky. */ }
  const replacement = canvas.cloneNode(false);
  canvas.replaceWith(replacement);
  const ctx = replacement.getContext('2d');
  if (!ctx) return null;
  let width = 1, height = 1;
  return {
    resize(w, h) {
      width = w; height = h;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      replacement.width = Math.round(w * ratio); replacement.height = Math.round(h * ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    },
    drawSky(scene) {
      const gradient = ctx.createLinearGradient(0,0,0,height);
      gradient.addColorStop(0, scene.ground?.top ?? '#11132b');
      gradient.addColorStop(1, scene.ground?.low ?? '#38293e');
      ctx.fillStyle = gradient; ctx.fillRect(0,0,width,height);
      ctx.fillStyle = '#fff1c988';
      for(let i=0;i<140;i++) {
        const x = ((i * 173.21) % width + width) % width;
        const y = ((i * 73.07) % height + height) % height;
        ctx.fillRect(x,y,i%9===0?2:1,i%9===0?2:1);
      }
    },
    drawBody({ x, y, radius, kind, colors=['#fff8bf','#eebd67','#bd7442'], life=1 }) {
      if (radius <= 0) return;
      const g = ctx.createRadialGradient(x-radius*.35,y-radius*.35,0,x,y,radius);
      g.addColorStop(0, colors[2]); g.addColorStop(.55,colors[1]); g.addColorStop(1,colors[0]);
      ctx.save();
      if (kind === 'star') { ctx.shadowBlur=radius*.7; ctx.shadowColor='#ffae65'; ctx.globalAlpha=Math.min(1,life+.2); }
      ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
      if(kind==='gas') { ctx.strokeStyle='#d7b59899'; ctx.lineWidth=Math.max(1,radius*.16); ctx.beginPath(); ctx.ellipse(x,y,radius*1.7,radius*.42,-.28,0,Math.PI*2);ctx.stroke(); }
      ctx.restore();
    }
  };
}
