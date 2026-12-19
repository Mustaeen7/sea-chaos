const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const pad = document.getElementById("pad");

const world = {
  t: 0,
  keyTimes: [],
  storm: 0.15,
  tide: 0.2,
  sun: 0.0,
  lanterns: 1,
  shake: 0,
  flash: 0,
  meteors: [],
  rain: Array.from({ length: 90 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    len: 10 + Math.random() * 14
  }))
};

let audioCtx = null;
let soundOn = false;

function beep(freq, dur = 0.18, type = "triangle", gainVal = 0.06) {
  if (!soundOn || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + dur);
}

document.getElementById("soundBtn").addEventListener("click", () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  soundOn = !soundOn;
  document.getElementById("soundBtn").textContent = soundOn ? "SOUND: ON" : "SOUND: OFF";
  if (soundOn) beep(440, 0.12);
});

function spawnMeteor() {
  world.meteors.push({
    x: 200 + Math.random() * (canvas.width - 260),
    y: -20,
    vx: -4 - Math.random() * 3,
    vy: 7 + Math.random() * 4
  });
  world.shake = Math.max(world.shake, 10);
  world.storm = Math.min(1, world.storm + 0.12);
  beep(130, 0.25, "sawtooth", 0.08);
}

pad.addEventListener("keydown", (e) => {
  const now = performance.now();
  world.keyTimes.push(now);
  world.storm = Math.min(1, world.storm + 0.035);
  if (e.key === "Backspace") spawnMeteor();
  else beep(260 + Math.random() * 140, 0.04, "sine", 0.025);
});

document.getElementById("commitBtn").addEventListener("click", () => {
  world.lanterns = Math.min(5, world.lanterns + 1);
  world.tide = Math.max(0.12, world.tide - 0.05);
  beep(523.25, 0.16);
});

document.getElementById("pushBtn").addEventListener("click", () => {
  world.sun = 1;
  world.storm = 0.05;
  world.tide = 0.15;
  world.meteors = [];
  beep(523.25, 0.22);
  setTimeout(() => beep(659.25, 0.22), 90);
  setTimeout(() => beep(783.99, 0.35), 180);
});

document.getElementById("errBtn").addEventListener("click", () => {
  world.flash = 1;
  world.shake = 18;
  world.storm = Math.min(1, world.storm + 0.28);
  beep(95, 0.4, "sawtooth", 0.11);
});

document.getElementById("burstBtn").addEventListener("click", () => {
  for (let i = 0; i < 5; i++) setTimeout(spawnMeteor, i * 90);
});

function computeWpm() {
  const cutoff = performance.now() - 10000;
  world.keyTimes = world.keyTimes.filter((t) => t > cutoff);
  return Math.round((world.keyTimes.length / 10) * 12);
}

function drawScene() {
  world.t += 0.02;
  const wpm = computeWpm();
  world.storm = Math.max(0.05, world.storm - 0.0012);
  world.sun = Math.max(0, world.sun - 0.0008);
  world.shake *= 0.9;
  world.flash *= 0.9;

  const waterY = canvas.height * (0.82 - world.tide * 0.22);
  const sx = (Math.random() - 0.5) * world.shake;
  const sy = (Math.random() - 0.5) * world.shake;

  ctx.save();
  ctx.translate(sx, sy);

  // Sky (shifts from storm slate to sunrise amber)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
  skyGrad.addColorStop(0, world.sun > 0.3 ? "#2b1d3d" : "#0e1320");
  skyGrad.addColorStop(1, world.sun > 0.3 ? "#e07a3f" : "#252c40");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, canvas.width + 40, waterY + 30);

  // Sun disc on git push
  if (world.sun > 0.05) {
    ctx.fillStyle = `rgba(255, 214, 112, ${world.sun})`;
    ctx.beginPath();
    ctx.arc(canvas.width * 0.75, waterY - 24 * world.sun, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Meteors
  ctx.strokeStyle = "#ff6b4a";
  ctx.lineWidth = 3;
  world.meteors.forEach((m) => {
    m.x += m.vx;
    m.y += m.vy;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - m.vx * 4, m.y - m.vy * 4);
    ctx.stroke();
  });
  world.meteors = world.meteors.filter((m) => m.y < waterY + 20);

  // Flat-2D Ship silhouette
  const bob = Math.sin(world.t * (1.5 + world.storm * 4)) * (4 + world.storm * 10);
  const tilt = Math.cos(world.t * (1.2 + world.storm * 3)) * (0.03 + world.storm * 0.08);
  ctx.save();
  ctx.translate(canvas.width * 0.45, waterY - 12 + bob);
  ctx.rotate(tilt);
  ctx.fillStyle = "#090b10";
  ctx.beginPath();
  ctx.moveTo(-95, -18);
  ctx.lineTo(105, -18);
  ctx.lineTo(75, 18);
  ctx.lineTo(-70, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-6, -110, 10, 95);
  ctx.beginPath();
  ctx.moveTo(4, -102);
  ctx.lineTo(66, -42);
  ctx.lineTo(4, -36);
  ctx.closePath();
  ctx.fill();

  // Lanterns lit by git commit
  ctx.fillStyle = "#ffd166";
  for (let i = 0; i < world.lanterns; i++) {
    ctx.beginPath();
    ctx.arc(-55 + i * 26, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ocean waves
  ctx.fillStyle = "#0c1826";
  ctx.beginPath();
  ctx.moveTo(-20, canvas.height + 20);
  for (let x = -20; x <= canvas.width + 20; x += 24) {
    const wave = Math.sin(x * 0.025 + world.t * (2 + world.storm * 5)) * (4 + world.storm * 14);
    ctx.lineTo(x, waterY + wave);
  }
  ctx.lineTo(canvas.width + 20, canvas.height + 20);
  ctx.closePath();
  ctx.fill();

  // Rain streaks
  if (world.storm > 0.25) {
    ctx.strokeStyle = `rgba(180, 210, 255, ${world.storm * 0.45})`;
    ctx.lineWidth = 1.5;
    world.rain.forEach((r) => {
      r.x -= 3 + world.storm * 6;
      r.y += 10 + world.storm * 10;
      if (r.y > waterY || r.x < 0) {
        r.x = Math.random() * (canvas.width + 160);
        r.y = -20;
      }
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + r.len);
      ctx.stroke();
    });
  }

  // Error flash overlay
  if (world.flash > 0.04) {
    ctx.fillStyle = `rgba(224, 60, 60, ${world.flash * 0.35})`;
    ctx.fillRect(-20, -20, canvas.width + 40, canvas.height + 40);
  }

  ctx.restore();

  document.getElementById("wpmVal").textContent = wpm;
  document.getElementById("stormVal").textContent = `${Math.round(world.storm * 100)}%`;
  document.getElementById("tideVal").textContent = `${Math.round(world.tide * 100)}%`;
  requestAnimationFrame(drawScene);
}

drawScene();