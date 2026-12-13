const TAU = Math.PI * 2;
const KEY = "spin-wheel-names";
const PALETTE = [
  "#e63946", "#2a9d8f", "#3d5a80", "#f4a261", "#8338ec",
  "#ff006e", "#0b7a75", "#c04d1b", "#457b9d", "#6d597a",
];

const wrap = document.getElementById("wrap");
const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const form = document.getElementById("form");
const input = document.getElementById("nameInput");
const listEl = document.getElementById("names");
const countEl = document.getElementById("count");
const emptyEl = document.getElementById("empty");
const clearBtn = document.getElementById("clear");
const spinBtn = document.getElementById("spin");
const modal = document.getElementById("modal");
const winnerEl = document.getElementById("winner");
const againBtn = document.getElementById("again");
const removeBtn = document.getElementById("removeWinner");
const closeBtn = document.getElementById("close");
const soundBtn = document.getElementById("sound");
const fx = document.getElementById("fx");
const fxc = fx.getContext("2d");

let names = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (Array.isArray(saved)) names = saved.filter((n) => typeof n === "string");
} catch (_) {}

let rotation = Math.random() * TAU;
let spinning = false;
let dpr = 1;
let size = 300;
let pending = null;
let winner = -1;
let parts = [];
let fxRunning = false;
let fxLast = 0;

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(names));
  } catch (_) {}
}

function commit() {
  save();
  renderList();
  draw();
}

function updateState() {
  spinBtn.disabled = names.length === 0 || spinning;
  countEl.textContent = names.length + " nama";
  emptyEl.hidden = names.length > 0;
}

function renderList() {
  listEl.innerHTML = "";
  names.forEach((name, i) => {
    const li = document.createElement("li");

    const sw = document.createElement("span");
    sw.className = "swatch";
    sw.style.background = PALETTE[i % PALETTE.length];

    const label = document.createElement("span");
    label.className = "label";
    label.textContent = name;

    const del = document.createElement("button");
    del.className = "del";
    del.type = "button";
    del.setAttribute("aria-label", "Hapus");
    del.textContent = "\u00d7";
    del.addEventListener("click", () => {
      names.splice(i, 1);
      commit();
    });

    li.append(sw, label, del);
    listEl.append(li);
  });
  updateState();
}

function textOn(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "rgba(18, 22, 34, 0.92)" : "rgba(255, 255, 255, 0.96)";
}

function draw() {
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.455;

  if (names.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
    ctx.lineWidth = Math.max(5, size * 0.018);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.86, 0, TAU);
    ctx.setLineDash([size * 0.012, size * 0.022]);
    ctx.lineWidth = Math.max(2, size * 0.004);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }

  const seg = TAU / names.length;
  const fontPx = Math.max(
    10,
    Math.min(size * 0.036, seg * size * 0.3 * 0.9),
  );

  const glow = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  glow.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0.16)");

  for (let i = 0; i < names.length; i++) {
    const center = -Math.PI / 2 + i * seg + rotation;
    const start = center - seg / 2;
    const color = PALETTE[i % PALETTE.length];

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, start, start + seg);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    ctx.fillStyle = glow;
    ctx.fill();

    if (names.length > 1) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(
        cx + Math.cos(start) * R,
        cy + Math.sin(start) * R,
      );
      ctx.strokeStyle = "rgba(8, 12, 22, 0.22)";
      ctx.lineWidth = Math.max(1, size * 0.0022);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(center);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.font = "700 " + fontPx.toFixed(1) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = textOn(color);

    let label = names[i];
    const maxW = size * 0.245;
    if (ctx.measureText(label).width > maxW) {
      while (label.length > 1 && ctx.measureText(label + "\u2026").width > maxW) {
        label = label.slice(0, -1);
      }
      label = label.replace(/\s+$/, "") + "\u2026";
    }
    ctx.fillText(label, R - size * 0.042, 0);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
  ctx.lineWidth = Math.max(2, size * 0.006);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.165, 0, TAU);
  ctx.fillStyle = "#0a0e1a";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = Math.max(1, size * 0.003);
  ctx.stroke();
}

function resize() {
  const rect = wrap.getBoundingClientRect();
  const next = Math.max(120, Math.round(Math.min(rect.width, rect.height)));
  if (next === size && canvas.width) {
    draw();
    return;
  }
  size = next;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.style.width = size + "px";
  canvas.style.height = size + "px";
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function pick() {
  const idx = pending === null ? -1 : names.lastIndexOf(pending);
  pending = null;
  return idx >= 0 ? idx : Math.floor(Math.random() * names.length);
}

function normalize(angle) {
  return ((angle % TAU) + TAU) % TAU;
}

function spin() {
  if (spinning || names.length === 0) return;
  spinning = true;
  updateState();
  modal.hidden = true;

  const idx = pick();
  const seg = TAU / names.length;
  const jitter = (Math.random() - 0.5) * seg * 0.5;
  const target = normalize(-idx * seg + jitter);
  WheelSound.whooshStart();

  const start = rotation;
  const from = normalize(start);

  let delta = target - from;
  if (delta < 0) delta += TAU;

  const turns = 6 + Math.floor(Math.random() * 3);
  const total = turns * TAU + delta;
  const duration = 4300 + Math.random() * 900;
  const t0 = performance.now();

  let lastIdx = -1;
  let lastRot = start;
  let lastTime = t0;
  let lastTick = 0;

  function frame(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 4);
    rotation = start + total * eased;

    const dt = Math.max(1, now - lastTime) / 1000;
    const omega = Math.abs(rotation - lastRot) / dt;
    lastRot = rotation;
    lastTime = now;

    const speed = Math.min(1, omega / 26);
    WheelSound.whooshSet(speed, speed * 0.9);

    const under = Math.floor(normalize(-rotation) / seg) % names.length;
    if (under !== lastIdx) {
      lastIdx = under;
      if (now - lastTick > 22) {
        lastTick = now;
        WheelSound.tick(0.3 + speed * 0.7);
      }
    }

    draw();

    if (p < 1) {
      requestAnimationFrame(frame);
      return;
    }

    spinning = false;
    rotation = normalize(rotation);
    draw();
    updateState();
    WheelSound.whooshStop();
    showResult(idx);
  }

  requestAnimationFrame(frame);
}

function fxResize() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = Math.round(window.innerWidth * d);
  fx.height = Math.round(window.innerHeight * d);
  fxc.setTransform(d, 0, 0, d, 0, 0);
}

const FX_COLORS = [
  "#ffd166", "#ffe9a8", "#ffffff", "#ff6b6b",
  "#4d96ff", "#6bcb77", "#b983ff", "#ff9f45",
];

function burst(x, y, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const speed = 3 + Math.random() * 13;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      w: 4 + Math.random() * 7,
      h: 3 + Math.random() * 5,
      rot: Math.random() * TAU,
      vr: (Math.random() - 0.5) * 0.5,
      color: FX_COLORS[(Math.random() * FX_COLORS.length) | 0],
      life: 0,
      max: 1.3 + Math.random() * 0.9,
      round: Math.random() < 0.32,
    });
  }
  if (!fxRunning) {
    fxRunning = true;
    fxLast = 0;
    requestAnimationFrame(fxLoop);
  }
}

function fxLoop(now) {
  const dt = fxLast ? Math.min(2.5, (now - fxLast) / 16.7) : 1;
  fxLast = now;

  fxc.clearRect(0, 0, window.innerWidth, window.innerHeight);
  parts = parts.filter((p) => p.life < p.max);

  for (const p of parts) {
    p.life += dt / 60;
    p.vy += 0.34 * dt;
    p.vx *= Math.pow(0.985, dt);
    p.vy *= Math.pow(0.99, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;

    fxc.globalAlpha = Math.max(0, Math.min(1, (1 - p.life / p.max) * 1.7));
    fxc.fillStyle = p.color;
    fxc.save();
    fxc.translate(p.x, p.y);
    fxc.rotate(p.rot);
    if (p.round) {
      fxc.beginPath();
      fxc.arc(0, 0, p.w / 2, 0, TAU);
      fxc.fill();
    } else {
      fxc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    fxc.restore();
  }

  fxc.globalAlpha = 1;

  if (parts.length) {
    requestAnimationFrame(fxLoop);
  } else {
    fxRunning = false;
    fxc.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function showResult(idx) {
  winner = idx;
  winnerEl.textContent = names[idx];
  modal.hidden = false;
  closeBtn.focus({ preventScroll: true });

  const rect = wrap.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * 0.45;

  WheelSound.win();
  burst(cx, cy, 130);
  setTimeout(() => burst(cx, cy, 60), 280);
}

function closeModal() {
  modal.hidden = true;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = input.value.trim().replace(/\s+/g, " ");
  if (!name) return;
  names.push(name);
  pending = name;
  input.value = "";
  input.focus();
  commit();
});

clearBtn.addEventListener("click", () => {
  if (names.length === 0) return;
  names = [];
  pending = null;
  commit();
});

spinBtn.addEventListener("click", spin);
againBtn.addEventListener("click", () => {
  closeModal();
  spin();
});
removeBtn.addEventListener("click", () => {
  if (winner >= 0 && winner < names.length) names.splice(winner, 1);
  winner = -1;
  closeModal();
  commit();
});
closeBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});

function syncSoundBtn() {
  const off = WheelSound.isMuted();
  soundBtn.textContent = off ? "\uD83D\uDD07" : "\uD83D\uDD0A";
  soundBtn.setAttribute("aria-label", off ? "Nyalakan suara" : "Matikan suara");
}

soundBtn.addEventListener("click", () => {
  WheelSound.setMuted(!WheelSound.isMuted());
  syncSoundBtn();
});

new ResizeObserver(resize).observe(wrap);
window.addEventListener("resize", () => {
  resize();
  fxResize();
});

syncSoundBtn();

renderList();
resize();
fxResize();
