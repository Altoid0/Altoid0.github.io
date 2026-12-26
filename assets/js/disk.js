// Wide disk. Trace the fixed camera once, then advect the gas texture along
// the orbits. A worker owns the canvas so neither step blocks the page.
const { abs, atan2, cos, exp, floor, log, max, min, PI, pow, sin, sqrt } = Math;
const tau = 2 * PI;
const square = x => x * x;
const clamp = x => max(0, min(1, x));
function smooth(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

// Rays start at a distant observer. Integrate the Schwarzschild orbit equation
// u'' = 1.5 u² - u, where u is the inverse radius in Schwarzschild units.
// Cache the paths by impact parameter and angle, up to one full revolution.
function traceRays() {
  const rays = 1728, steps = 540, spacing = .012;
  const path = new Float32Array(rays * steps);
  const dt = tau / (steps - 1);
  path.fill(1, 1, steps);
  for (let i = 1; i < rays; i++) {
    let u = 0, velocity = 1 / (i * spacing);
    for (let j = 0; j < steps; j++) {
      path[i * steps + j] = u;
      const a = u * (1.5 * u - 1);
      const mid = u + dt * .5 * velocity + dt * dt * .125 * a;
      const a2 = mid * (1.5 * mid - 1);
      const end = u + dt * velocity + dt * dt * .5 * a2;
      u += dt * velocity + dt * dt / 6 * (a + 2 * a2);
      velocity += dt * (a + 4 * a2 + end * (1.5 * end - 1)) / 6;
      if (u >= 1) {
        path.fill(1, i * steps + j + 1, (i + 1) * steps);
        break;
      }
      if (u <= 0) break;
    }
  }

  return function radius(impact, angle) {
    const x = impact / spacing, y = angle * (steps - 1) / tau;
    const ix = floor(x), iy = floor(y);
    if (ix >= rays - 1 || iy >= steps - 1) return Infinity;
    const f = x - ix, g = y - iy, n = ix * steps + iy;
    const a = path[n] * (1 - g) + path[n + 1] * g;
    const b = path[n + steps] * (1 - g) + path[n + steps + 1] * g;
    return 1 / (a + f * (b - a));
  };
}

let seed = 19293671;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const grid = Float32Array.from({ length: 65536 }, () => random() - .5);

function noise(x, y) {
  const a = floor(x), b = floor(y);
  x = smooth(x - a);
  y = smooth(y - b);
  const i = (b & 255) * 256, j = ((b + 1) & 255) * 256;
  const m = a & 255, n = (a + 1) & 255;
  return (grid[i + m] * (1 - x) + grid[i + n] * x) * (1 - y)
    + (grid[j + m] * (1 - x) + grid[j + n] * x) * y;
}

function layers(x, y) {
  return noise(x, y) + .56 * noise(1.56*x - 1.31*y, 1.31*x + 1.56*y)
    + .34 * noise(4.12*y, 4.12*x) + .21 * noise(8.6*x, 8.6*y)
    + .13 * noise(17*x, 17*y) + .084 * noise(34*x, 34*y) + .05 * noise(69*x, 69*y);
}

function turbulence(x, y) {
  const q = layers(x * .024, y * .036);
  const k = layers(x * .014 + q * .24, y * .08 + q * .96);
  return max(.03, .62 + .44*k + .24*q + .23*layers(x*.041 + k*.36, y*.26 + .7*k)
    + .19*noise(x*.118, y*.87));
}

function gasTexture() {
  // Each row wraps once around the disk. Blend the seam at the end of the orbit.
  const gas = new Float32Array(1024 * 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 1024; x++) {
      const fade = smooth((x - 892) / 132);
      gas[y * 1024 + x] = turbulence(x, y) * (1 - fade)
        + (fade ? fade * turbulence(x - 1024, y) : 0);
    }
  }
  return gas;
}

// A warm-to-cool temperature ramp with logarithmic exposure. Store packed
// RGB values so each animated pixel needs only one lookup.
function film() {
  const ramps = [
    [[0,0,0],[87,20,5],[158,52,11],[217,89,22],[250,142,51],[255,191,105],[255,229,182],[255,248,226],[255,255,255]],
    [[0,0,0],[50,22,19],[119,60,34],[182,94,47],[230,143,84],[255,195,132],[255,234,202],[255,252,245],[255,255,255]],
    [[0,0,0],[26,20,26],[68,47,46],[124,88,72],[189,142,113],[232,195,167],[255,229,202],[255,251,237],[255,255,255]],
    [[0,0,0],[11,16,29],[31,39,57],[69,80,105],[115,135,161],[173,194,213],[221,231,241],[245,248,251],[255,255,255]],
    [[0,0,0],[6,14,31],[17,35,65],[40,72,121],[82,127,187],[132,183,236],[192,222,255],[230,245,255],[255,255,255]]
  ];
  const colors = new Uint32Array(33 * 4096);
  for (let j = 0; j <= 32; j++) {
    const hue = j / 8, base = floor(hue);
    for (let i = 0; i < 4096; i++) {
      const light = min(7.999, 3.36 * Math.log1p(i / 329)), n = floor(light);
      const channel = (r, c) => r[n][c] + (light - n) * (r[n+1][c] - r[n][c]);
      const value = c => Math.round((1 - hue + base) * channel(ramps[base], c)
        + (hue - base) * channel(ramps[min(base+1, 4)], c));
      colors[j * 4096 + i] = value(0) | (value(1) << 8) | (value(2) << 16);
    }
  }
  return colors;
}

function renderer(canvas, width) {
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext("2d");
  const frame = ctx.createImageData(width, canvas.height);
  const pixels = new Uint32Array(frame.data.buffer);
  const radius = traceRays(), gas = gasTexture(), colors = film();
  const wave = Float32Array.from({ length: 4096 }, (_, i) => sin(tau*i/4096));
  const scale = width / 1080, rs = 30, shadow = rs * 1.5 * sqrt(3);
  const tilt = -.119, cs = cos(tilt), sn = sin(tilt);
  const c = .086, sc = sqrt(1 - c*c);
  const size = pixels.length;
  const position = new Uint32Array(size), tint = new Uint32Array(size);
  const row = new Uint32Array(size), opacity = new Uint32Array(size);
  const phase = new Float32Array(size), speed = new Float32Array(size);
  const strength = new Float32Array(size), diffuse = new Float32Array(size);
  let count = 0;

  for (let j = 0; j < canvas.height; j++) {
    for (let i = 0; i < width; i++) {
      const x = (i + .5) / scale - 543, y = (j + .5) / scale - 299;
      const a = x * cs + y * sn, b = y * cs - x * sn;
      const distance = sqrt(a*a + b*b), impact = distance / rs;
      const angle = atan2(c * distance, b * sc);
      const azimuth = atan2(b / c, a);
      const ring = exp(-abs(distance - shadow) * 3.03);
      let peak = 0, emission = 0, coverage = 0, hue = 0, front = 0;

      // Two equatorial crossings produce the direct and lensed images.
      for (let pass = 0; pass < 2; pass++) {
        const r = radius(impact, angle + pass * PI);
        if (r <= 1.58 || r >= 37) continue;
        const alpha = smooth((37 - r) / 21) * smooth((r - 1.58) / 1.45);
        const boost = sqrt(1 - 1.5 / r) / (1 + sc*a / (rs * sqrt(2*r*r*r)));
        const profile = pow(4.08 / r, 3) * max(0, 1 - sqrt(3 / r)) * 7
          + .74 * exp(-square((r - 2.9) / .74));
        const temp = pow(max(.0001, profile), .25) * boost;
        const edge = 1 + .27*noise(r*3, 4) + .28*noise(r*10, 1) + .12*noise(r*38, 2);
        const flux = alpha * (1 - coverage) * pow(temp, 2.38) * edge * (pass ? .57 : 1);
        coverage += alpha * (1 - coverage);
        if (!pass) front = flux;
        hue += flux * clamp((temp - .54) * 1.03);
        emission += flux;
        if (flux > peak) {
          peak = flux;
          const logR = log(r / 1.54);
          phase[count] = -(azimuth + pass * PI) * 1024 / tau + logR * 191;
          speed[count] = 98 * pow(4 / r, 1.5);
          row[count] = floor(24 + logR * 142) * 1024;
        }
        if (coverage > .98) break;
      }
      if (emission < .0001 && ring < .003) continue;
      const blend = 4 * front * (emission - front) / max(.000001, emission * emission);
      const blurred = .26 + .66 * blend;
      const energy = emission * (.95 + .1 * random()) * 1.58;
      const mask = smooth((shadow + .42 - distance) * 1.45);
      position[count] = i + j * width;
      strength[count] = 896 * energy * (1 - blurred);
      diffuse[count] = energy * (169 + blurred * 492) + ring * 1180 * (1 - .93 * coverage);
      opacity[count] = Math.round(255 * max(mask, clamp(coverage + ring * 3))) << 24;
      tint[count] = Math.round(32 * clamp(hue / max(.001, emission))) * 4096;
      count++;
    }
  }

  function sample(y, x) {
    const n = floor(x), fraction = x - n;
    return gas[y + (n & 1023)] * (1 - fraction) + gas[y + ((n + 1) & 1023)] * fraction;
  }

  return function draw(time) {
    // Crossfade staggered phases to limit shear without a visible loop seam.
    const t1 = time % 7 - 3.5, t2 = t1 + (t1 < 0 ? 3.5 : -3.5);
    const weight = smooth(abs(t1) / 3.5);
    for (let i = 0; i < count; i++) {
      const y = row[i], u = phase[i], rate = speed[i];
      const first = sample(y, u - t1 * rate), second = sample(y, u - t2 * rate);
      const m = first + (second - first) * weight;
      const ripple = wave[(((y >> 10) * 11 + u * 4 - time * 172) | 0) & 4095];
      const heat = m * (.37 + m) + .13 * ripple + .11;
      const intensity = min(4095, max(0, diffuse[i] + strength[i] * heat)) | 0;
      pixels[position[i]] = opacity[i] | colors[tint[i] + intensity];
    }
    ctx.putImageData(frame, 0, 0);
  };
}

let draw, pending, previous = 0, time = 0;
function tick(now) {
  if (now - previous >= 32) {
    if (previous) time += min((now - previous) / 1000, .09);
    previous = now;
    draw(time);
  }
  pending = requestAnimationFrame(tick);
}

self.onmessage = ({ data }) => {
  if (data.surface) {
    draw = renderer(data.surface, data.width);
    draw(0);
    self.postMessage("ready");
    return;
  }
  if (pending) cancelAnimationFrame(pending);
  previous = 0;
  if (data.active) pending = requestAnimationFrame(tick);
};
