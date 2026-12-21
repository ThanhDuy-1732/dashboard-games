// The painted sky: one shader for the space behind everything, one for every planet and the Wick.

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0, 1);
  return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y),
             mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z);
}
float cloud(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
float cloud3(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
/* Soft steps, like washes of gouache. */
float wash(float v, float steps) { float s = v * steps; return (floor(s) + smoothstep(0.35, 0.65, fract(s))) / steps; }
`;

export const QUAD_VERTEX = `#version 300 es
uniform vec2 u_screen; uniform vec4 u_rect; out vec2 v_uv;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  v_uv = corner * u_rect.w;
  vec2 px = u_rect.xy + corner * vec2(1, -1) * u_rect.z * u_rect.w;
  gl_Position = vec4(px / u_screen * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_screen, u_drift, u_glow; uniform float u_time, u_life, u_zoom, u_ground;
uniform vec3 u_top, u_low; out vec4 color;
${NOISE}
float stars(vec2 p, float size, float rarity) {
  vec2 cell = floor(p / size), f = fract(p / size) - 0.5;
  float r = hash(cell);
  if (r < rarity) return 0.0;
  vec2 at = (vec2(hash(cell + 3.1), hash(cell + 8.7)) - 0.5) * 0.7;
  float d = length(f - at) * size, big = fract(r * 91.7);
  float twinkle = 0.75 + 0.25 * sin(u_time * (1.0 + big * 2.0) + r * 60.0);
  return smoothstep(0.7 + big * 1.5, 0.0, d) * twinkle * (0.45 + big);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_screen.y - gl_FragCoord.y);
  vec2 p = (px - 0.5 * u_screen) / u_screen.y;
  vec2 far = p * 1.5 + u_drift * 0.00016;
  vec2 bend = vec2(cloud(far * 1.4 + 3.0), cloud(far * 1.4 + 9.0));
  float smoke = cloud(far * 1.7 + bend * 1.7);
  float veil = wash(smoothstep(0.32, 0.78, smoke), 7.0);
  float second = wash(smoothstep(0.42, 0.8, cloud(far * 2.3 - bend * 1.2 + 20.0)), 6.0);
  vec3 c = mix(vec3(0.055, 0.065, 0.175), vec3(0.23, 0.13, 0.36), veil);
  c = mix(c, vec3(0.085, 0.29, 0.35), second * 0.62);
  c += vec3(0.42, 0.16, 0.22) * pow(veil, 3.0) * 0.5;
  float glow = 1.0 / (1.0 + pow(length(px - u_glow) / (u_screen.y * 0.36 * u_zoom), 1.7));
  vec3 warm = mix(vec3(0.62, 0.12, 0.10), vec3(1.0, 0.58, 0.24), u_life);
  c += warm * glow * (0.34 + 0.22 * veil) * (0.45 + 0.55 * u_life);
  float lights = stars(px + u_drift * 0.02, 34.0, 0.62) + stars(px + u_drift * 0.05 + 500.0, 90.0, 0.55) * 1.3;
  vec3 starlight = mix(vec3(1.0, 0.85, 0.66), vec3(0.72, 0.9, 1.0), hash(floor(px / 90.0)));
  if (u_ground > 0.5) {
    float h = px.y / u_screen.y;
    vec3 air = mix(u_top, u_low, wash(smoothstep(0.02, 0.74, h + (smoke - 0.5) * 0.22), 9.0));
    float streak = wash(smoothstep(0.5, 0.82, cloud(vec2(p.x * 1.3 + u_drift.x * 0.00008, p.y * 5.0) + 4.0)), 4.0);
    air = mix(air, mix(u_low, vec3(1.0), 0.3), streak * 0.34 * smoothstep(0.1, 0.5, h));
    air += warm * 0.25 / (1.0 + pow(length(px - u_glow) / (u_screen.y * 0.22), 2.0)) * u_life;
    c = air;
    lights *= 1.0 - smoothstep(0.12, 0.5, h);
  }
  c += starlight * lights;
  c += (hash(px) - 0.5) * 0.018;
  color = vec4(c, 1.0);
}`;

export const BODY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 color;
uniform int u_kind; uniform float u_time, u_seed, u_life, u_ring, u_size;
uniform vec3 u_c1, u_c2, u_c3; uniform vec2 u_light;
${NOISE}
mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

vec4 star(vec2 uv) {
  float d = length(uv), a = atan(uv.y, uv.x);
  vec3 hot = mix(vec3(1.0, 0.42, 0.22), vec3(1.0, 0.97, 0.80), u_life);
  vec3 edge = mix(vec3(0.5, 0.06, 0.12), vec3(1.0, 0.62, 0.20), u_life);
  float boil = cloud3(vec3(uv * 2.6, u_time * 0.12));
  float face = wash(clamp(1.1 - d * 0.75 + (boil - 0.5) * 1.1, 0.0, 1.0), 5.0);
  vec3 c = mix(edge, hot, face);
  float flame = cloud3(vec3(cos(a) * 2.4, sin(a) * 2.4, u_time * 0.16 - d * 0.9));
  float corona = wash(clamp((flame * 1.5 - 0.15) * (1.0 - smoothstep(0.95, 1.28 + flame * 0.62, d)), 0.0, 1.0), 4.0);
  float halo = 0.85 * pow(max(0.0, 1.0 - d / 4.0), 2.6) * min(1.0, u_life + 0.2);
  float disc = smoothstep(1.0, 1.0 - 0.02, d);
  float alpha = max(disc, corona * 0.85);
  vec3 outC = mix(edge * 1.05, c, disc);
  return vec4(outC * alpha + edge * halo * (1.0 - alpha), alpha + halo * 0.35 * (1.0 - alpha));
}

/* Surface colour in rgb, its own light in a. */
vec4 surface(vec3 n) {
  float big = cloud3(n * 2.1 + u_seed), fine = cloud3(n * 5.5 + u_seed + 4.0);
  vec3 c = u_c1; float own = 0.0;
  if (u_kind == 1) {
    float crack = abs(cloud3(n * 3.2 + u_seed + fine * 0.3) - 0.5);
    c = mix(u_c1, u_c2, wash(big, 5.0));
    own = smoothstep(0.055, 0.0, crack) + smoothstep(0.62, 0.72, big) * 0.7;
    c = mix(c, u_c3, clamp(own, 0.0, 1.0));
  } else if (u_kind == 2) {
    float dune = sin((n.y + big * 0.55) * 22.0 + fine * 4.0) * 0.5 + 0.5;
    c = mix(u_c1, u_c2, wash(big * 1.4 - 0.2, 5.0));
    c = mix(c, u_c3, dune * smoothstep(0.42, 0.62, big) * 0.75);
    c *= 1.0 - 0.28 * smoothstep(0.62, 0.7, fine);
  } else if (u_kind == 3) {
    c = mix(u_c1, u_c2, wash(smoothstep(0.3, 0.7, big), 5.0));
    c = mix(c, vec3(0.93, 0.78, 0.47), smoothstep(0.63, 0.645, cloud3(n * 2.6 + u_seed + 30.0)));
    vec3 q = n; q.xz = turn(n.y * 2.6) * q.xz;
    float storm = cloud3(q * vec3(2.4, 5.5, 2.4) + u_seed + 9.0 + u_time * 0.01);
    c = mix(c, u_c3, smoothstep(0.53, 0.6, storm) * 0.92);
  } else if (u_kind == 4) {
    float band = n.y * 5.5 + (big - 0.5) * 1.5 + sin(n.y * 14.0) * 0.16;
    float t = cloud3(vec3(band * 1.3, band * 0.4, 2.0) + fine * 0.22);
    c = mix(u_c1, u_c2, wash(smoothstep(0.28, 0.6, t), 5.0));
    c = mix(c, u_c3, wash(smoothstep(0.5, 0.74, t), 4.0));
    vec2 eye = (n.xy - vec2(0.28, -0.34)) * vec2(1.0, 2.0); float e = length(eye);
    c = mix(c, mix(u_c3, u_c1, step(0.5, fract(e * 8.0))), smoothstep(0.31, 0.28, e) * step(0.0, n.z));
  } else if (u_kind == 5) {
    c = mix(u_c1, u_c2, wash(smoothstep(0.35, 0.62, big), 5.0));
    float spots = smoothstep(0.66, 0.71, noise3(n * 8.0 + u_seed));
    c = mix(c, u_c3, spots); own = spots * 0.55;
  } else if (u_kind == 6) {
    float crack = abs(cloud3(n * 3.0 + u_seed) - 0.5);
    c = mix(u_c1, u_c2, wash(smoothstep(0.3, 0.6, fine), 5.0));
    c = mix(c, u_c3, smoothstep(0.5, 0.64, big)); c = mix(c, u_c1 * 0.75, smoothstep(0.022, 0.0, crack));
  } else if (u_kind == 7) {
    vec3 p = n * 3.1 + u_seed, cell = floor(p); float a = 9.0, b = 9.0, id = 0.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = cell + vec3(x, y, z); vec3 o = vec3(hash3(g), hash3(g + 5.2), hash3(g + 9.8));
      float d = length(g + o - p); if (d < a) { b = a; a = d; id = hash3(g + 2.0); } else if (d < b) b = d;
    }
    c = mix(u_c1, u_c2, wash(id, 4.0)); own = smoothstep(0.1, 0.02, b - a); c = mix(c, u_c3, own); own *= 0.85;
  } else if (u_kind == 8) {
    c = mix(u_c1, u_c2, wash(big, 4.0));
    own = smoothstep(0.80, 0.86, noise3(n * 11.0 + u_seed)); c = mix(c, u_c3, own);
  }
  return vec4(c, own);
}

vec4 ring(vec2 uv, bool front) {
  vec2 q = turn(0.36) * uv; if ((q.y > 0.0) == front) return vec4(0);
  float r = length(vec2(q.x, q.y / 0.27));
  float body = smoothstep(1.34, 1.37, r) * smoothstep(2.0, 1.96, r) * (1.0 - smoothstep(0.02, 0.0, abs(r - 1.68)));
  float tone = wash(noise(vec2(r * 21.0, 3.0)), 4.0);
  vec3 c = mix(u_c2, u_c3, tone);
  vec2 l = normalize(u_light + 1e-4); float behind = smoothstep(0.0, 0.3, -dot(uv, l));
  float shade = 1.0 - 0.6 * behind * smoothstep(1.0, 0.9, abs(uv.x * l.y - uv.y * l.x));
  return vec4(c * shade, body * (0.55 + tone * 0.4));
}

void main() {
  if (u_kind == 0) { color = star(v_uv); return; }
  float d = length(v_uv);
  vec4 acc = vec4(0);
  if (u_ring > 0.5) { vec4 back = ring(v_uv, false); acc = vec4(back.rgb * back.a, back.a); }
  float soft = 1.5 / u_size;
  float disc = smoothstep(1.0 + soft, 1.0 - soft, d);
  vec3 n = vec3(v_uv, sqrt(max(0.0, 1.0 - d * d)));
  vec3 light = normalize(vec3(u_light, 0.5));
  float lit = dot(n, light);
  vec3 m = n; m.xy = turn(0.3) * m.xy; m.xz = turn(u_time * 0.035 + u_seed) * m.xz;
  vec4 s = surface(m);
  float tone = wash(smoothstep(-0.28, 0.85, lit), 4.0);
  vec3 night = s.rgb * vec3(0.17, 0.2, 0.36) + vec3(0.012, 0.018, 0.05);
  vec3 c = mix(night, s.rgb * vec3(1.14, 1.05, 0.94), tone);
  c += s.rgb * s.a * (1.0 - tone) * 0.9;
  float rim = pow(1.0 - n.z, 3.0);
  c += mix(u_c3, vec3(1.0), 0.25) * rim * smoothstep(-0.15, 0.7, lit) * 0.6;
  acc = mix(acc, vec4(c, 1.0), disc);
  float air = exp(-max(0.0, d - 1.0) * 13.0) * (1.0 - disc) * smoothstep(-0.5, 0.8, dot(normalize(v_uv + 1e-4), normalize(u_light + 1e-4))) * 0.55;
  acc += vec4(u_c3 * air, air * 0.4) * (1.0 - acc.a);
  if (u_ring > 0.5) { vec4 f = ring(v_uv, true); acc = vec4(mix(acc.rgb, f.rgb, f.a), max(acc.a, f.a)); }
  color = acc;
}`;
