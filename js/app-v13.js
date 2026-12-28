"use strict";
const API_BASE = "https://noetica-api.houseartbase.workers.dev";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, c) => (c || document).querySelector(s);
const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

/* mobile menu */
const burger = $("#burger"), menu = $("#mobile-menu");
if (burger && menu) {
  const setMenu = open => {
    burger.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  $$("a", menu).forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
}

/* reveal on scroll */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
}, { threshold: 0.12 });
$$(".reveal").forEach(el => io.observe(el));

/* back to top */
const toTop = $("#to-top");
if (toTop) {
  addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > 700), { passive: true });
  toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));
}
const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

/* card glow follows pointer */
$$(".card").forEach(card => {
  card.addEventListener("pointermove", e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
    card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
  });
});

/* share on X */
$$("[data-share]").forEach(btn => {
  btn.addEventListener("click", () => {
    const text = btn.getAttribute("data-share");
    const url = "https://noetica.ink";
    open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url), "_blank", "noopener,width=560,height=520");
  });
});

/* living synapse field behind page */
(function synapseField() {
  const cv = $("#synapse-bg"); if (!cv || reduced) return;
  const ctx = cv.getContext("2d");
  let W, H, nodes = [], pointer = { x: -9999, y: -9999 }, raf = null, ripples = [];
  const COLORS = ["91,33,182", "184,18,143", "109,156,0", "14,125,153"];
  function resize() {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = Math.min(64, Math.max(26, Math.floor(W * H / 26000)));
    nodes = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .32, vy: (Math.random() - .5) * .32,
      r: 1.4 + Math.random() * 2.2, c: COLORS[i % COLORS.length],
      ph: Math.random() * Math.PI * 2
    }));
  }
  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of nodes) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy);
      if (d < 190 && d > 1) { p.x += dx / d * .55; p.y += dy / d * .55; }
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 150) {
          ctx.strokeStyle = "rgba(178,120,255," + (0.16 * (1 - d / 150)) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (const p of nodes) {
      const glow = .55 + .45 * Math.sin(t / 900 + p.ph);
      ctx.fillStyle = "rgba(" + p.c + "," + (0.75 * glow) + ")";
      ctx.shadowColor = "rgba(" + p.c + ",.9)"; ctx.shadowBlur = 9 * glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (pointer.x > -100) {
      for (const p of nodes) {
        const d = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        if (d < 210) {
          ctx.strokeStyle = "rgba(184,18,143," + (0.34 * (1 - d / 210)) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(pointer.x, pointer.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
      }
    }
    ripples = ripples.filter(rp => t - rp.t0 < 900);
    for (const rp of ripples) {
      const k = (t - rp.t0) / 900;
      ctx.strokeStyle = "rgba(168,247,80," + (0.55 * (1 - k)) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, 14 + k * 150, 0, Math.PI * 2); ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }
  resize(); addEventListener("resize", resize);
  addEventListener("pointermove", e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  addEventListener("pointerdown", e => { ripples.push({ x: e.clientX, y: e.clientY, t0: performance.now() }); }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();

/* hero Mind Eye: spring physics, drag, natural blink with layered lids */
window.__noeticaBlinkCount = 0;
(function mindEye() {
  const iris = $("#iris-group"), eye = $("#eye-group"), stage = $("#eye-stage");
  const lidT = $("#lid-top"), lidB = $("#lid-bottom"), lidE = $("#lid-top-edge"), halo = $(".eye-halo");
  const plate = $(".specimen-plate");
  if (!iris || !stage) return;
  const S = { x:0, y:0, vx:0, vy:0, tx:0, ty:0,          /* iris spring */
              rx:0, ry:0, vrx:0, vry:0, trx:0, try_:0,   /* tilt spring */
              dx:0, dy:0, vdx:0, vdy:0, tdx:0, tdy:0,    /* drag spring */
              dil:1, vdil:0, tdil:1 };                    /* pupil dilation */
  let dragging = false, dragId = null, startX = 0, startY = 0, visible = true, raf = null, last = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function aim(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, m = Math.min(30, d / 12);
    S.tx = dx / d * m; S.ty = dy / d * m * .7;
    S.try_ = clamp(dx / r.width, -1, 1) * 11;
    S.trx = clamp(-dy / r.height, -1, 1) * 9;
  }
  addEventListener("pointermove", e => {
    if (dragging && e.pointerId === dragId) {
      S.tdx = clamp(e.clientX - startX, -64, 64);
      S.tdy = clamp((e.clientY - startY) * .55, -34, 34);
      S.try_ = S.tdx * .22; S.trx = -S.tdy * .2;
      S.tx = S.tdx * .42; S.ty = S.tdy * .42;
    } else if (e.pointerType !== "touch") aim(e.clientX, e.clientY);
  }, { passive: true });
  stage.addEventListener("pointerdown", e => {
    dragging = true; dragId = e.pointerId; startX = e.clientX; startY = e.clientY;
    stage.classList.add("dragging"); S.tdil = 1.16;
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  });
  const release = e => {
    if (!dragging || (e && e.pointerId !== dragId)) return;
    dragging = false; stage.classList.remove("dragging");
    S.tdx = 0; S.tdy = 0; S.tdil = 1;
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") S.tdil = 1.1; });
  stage.addEventListener("pointerleave", () => { if (!dragging) { S.tdil = 1; S.tx = 0; S.ty = 0; S.trx = 0; S.try_ = 0; } });
  stage.addEventListener("keydown", e => {
    const step = 14;
    if (e.key === "ArrowLeft") { S.tx = -26; S.try_ = -10; e.preventDefault(); }
    if (e.key === "ArrowRight") { S.tx = 26; S.try_ = 10; e.preventDefault(); }
    if (e.key === "ArrowUp") { S.ty = -18; S.trx = 8; e.preventDefault(); }
    if (e.key === "ArrowDown") { S.ty = 18; S.trx = -8; e.preventDefault(); }
    if (e.key === " " || e.key === "Enter") { blinkNow(); e.preventDefault(); }
    void step;
  });
  function spring(cur, vel, target, stiff, damp, dt) {
    const f = (target - cur) * stiff - vel * damp;
    vel += f * dt; cur += vel * dt;
    return [cur, vel];
  }
  function frame(now) {
    raf = null;
    if (!visible || document.hidden) return;
    const dt = Math.min(.033, Math.max(.001, (now - last) / 1000 || .016)); last = now;
    const t = now / 1000;
    /* idle life: slow breathing drift so specimen moves inside 2s with zero input */
    const idleX = reduced ? 0 : Math.sin(t * .55) * 7, idleY = reduced ? 0 : Math.cos(t * .42) * 4.5;
    const bobY = reduced ? 0 : Math.sin(t * 1.05) * 7;
    const swayR = reduced ? 0 : Math.sin(t * .5) * 1.1;
    [S.x, S.vx] = spring(S.x, S.vx, S.tx + idleX, 90, 13, dt);
    [S.y, S.vy] = spring(S.y, S.vy, S.ty + idleY, 90, 13, dt);
    [S.rx, S.vrx] = spring(S.rx, S.vrx, S.trx, 70, 11, dt);
    [S.ry, S.vry] = spring(S.ry, S.vry, S.try_, 70, 11, dt);
    [S.dx, S.vdx] = spring(S.dx, S.vdx, S.tdx, dragging ? 170 : 85, dragging ? 20 : 9.5, dt);
    [S.dy, S.vdy] = spring(S.dy, S.vdy, S.tdy, dragging ? 170 : 85, dragging ? 20 : 9.5, dt);
    [S.dil, S.vdil] = spring(S.dil, S.vdil, S.tdil, 110, 12, dt);
    iris.setAttribute("transform",
      "translate(" + S.x.toFixed(2) + " " + S.y.toFixed(2) + ") translate(300 300) scale(" +
      S.dil.toFixed(3) + ") translate(-300 -300)");
    stage.style.transform =
      "translate3d(" + S.dx.toFixed(2) + "px," + (S.dy + bobY).toFixed(2) + "px,0) " +
      "rotateX(" + S.rx.toFixed(2) + "deg) rotateY(" + S.ry.toFixed(2) + "deg) rotate(" + swayR.toFixed(2) + "deg)";
    if (halo) {
      halo.style.transform = "translate(" + (-S.ry * 2.2).toFixed(1) + "px," + (S.rx * 2).toFixed(1) + "px) scale(" +
        (1 + Math.abs(S.ry) * .012).toFixed(3) + ")";
      halo.style.opacity = String(.75 + Math.min(.25, Math.abs(S.ry) * .02));
    }
    if (plate) plate.style.boxShadow =
      (10 - S.ry * 1.1).toFixed(1) + "px " + (12 + S.rx).toFixed(1) + "px 0 rgba(30,17,51,.16)";
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(en => { visible = en[0].isIntersecting; kick(); }, { threshold: 0, rootMargin: '260px 0px' }).observe(stage);
  document.addEventListener("visibilitychange", kick);
  kick();
  /* natural blink: layered lids close, eye squashes a touch, sometimes double */
  let blinking = false;
  function blinkNow() {
    if (blinking || reduced || !lidT || !lidB) return;
    blinking = true; window.__noeticaBlinkCount++;
    const t0 = performance.now(), dur = 340;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      const close = k < .38 ? (k / .38) : 1 - (k - .38) / .62;
      const e = close * close * (3 - 2 * close);
      lidT.style.transform = "scaleY(" + (e * 1.04).toFixed(3) + ")";
      if (lidE) { lidE.style.transformOrigin = "50% 0%"; lidE.style.transform = "scaleY(" + (e * 1.04).toFixed(3) + ")"; }
      lidB.style.transform = "scaleY(" + (e * .92).toFixed(3) + ")";
      if (eye) {
        eye.style.transformOrigin = "300px 300px";
        eye.style.transform = "scaleY(" + (1 - e * .1).toFixed(3) + ")";
      }
      if (k < 1) requestAnimationFrame(step);
      else {
        blinking = false;
        lidT.style.transform = "scaleY(0)"; lidB.style.transform = "scaleY(0)"; if (lidE) lidE.style.transform = "scaleY(0)";
        if (eye) eye.style.transform = "scaleY(1)";
      }
    })(t0);
  }
  window.__noeticaBlink = blinkNow;
  if (!reduced) {
    (function schedule() {
      setTimeout(() => {
        blinkNow();
        if (Math.random() < .22) setTimeout(blinkNow, 420);
        schedule();
      }, 2100 + Math.random() * 3000);
    })();
    setTimeout(blinkNow, 1400);
  }
})();

/* procedural mind creatures */
let uid = 0;
function creatureSVG(o) {
  uid++;
  const g = "cg" + uid, ig = "ig" + uid;
  const horns = o.horns || 0, antennae = o.antennae || 0, spots = o.spots || 0, nodes = o.nodes || 0;
  let hornSvg = "";
  const hornCols = ["#ffb7e6", "#a8f750", "#ffb7e6", "#35e0ff", "#ff4fd8"];
  for (let i = 0; i < horns; i++) {
    const x = 100 + (i - (horns - 1) / 2) * 34, h = i === Math.floor(horns / 2) && horns % 2 ? 62 : 48;
    hornSvg += '<path d="M' + (x - 9) + ' 62 L' + x + ' ' + (62 - h) + ' L' + (x + 9) + ' 62 Z" fill="' + hornCols[i % hornCols.length] + '"/>' +
      '<circle cx="' + x + '" cy="' + (58 - h) + '" r="5" fill="' + hornCols[i % hornCols.length] + '"/>';
  }
  let antSvg = "";
  for (let i = 0; i < antennae; i++) {
    const x = 100 + (i - (antennae - 1) / 2) * 44, bend = (i - (antennae - 1) / 2) * 14;
    antSvg += '<path d="M' + x + ' 58 Q' + (x + bend) + ' 26 ' + (x + bend * 1.7) + ' 12" fill="none" stroke="' + o.body2 + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="' + (x + bend * 1.7) + '" cy="11" r="6.5" fill="' + o.glow + '"/>';
  }
  let spotSvg = "";
  const spotPos = [[52, 138], [148, 132], [66, 162], [136, 160], [100, 172], [44, 112], [156, 108]];
  for (let i = 0; i < Math.min(spots, spotPos.length); i++) {
    spotSvg += '<circle cx="' + spotPos[i][0] + '" cy="' + spotPos[i][1] + '" r="' + (4 + (i % 3) * 1.6) + '" fill="' + (i % 2 ? o.glow : "#35e0ff") + '" opacity=".9"/>';
  }
  let nodeSvg = "";
  for (let i = 0; i < nodes; i++) {
    const a = (i / nodes) * Math.PI * 2 - Math.PI / 2;
    const x = 100 + Math.cos(a) * 88, y = 108 + Math.sin(a) * 82;
    nodeSvg += '<line x1="100" y1="108" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="rgba(230,205,255,.35)" stroke-width="1.4"/>' +
      '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5" fill="' + ["#a8f750", "#35e0ff", "#ff4fd8", "#ffb7e6"][i % 4] + '"/>';
  }
  return '<svg class="creature-live" viewBox="0 0 200 200" width="' + o.size + '" height="' + o.size + '" role="img" aria-label="' + o.label + '">' +
    '<defs><radialGradient id="' + g + '" cx="38%" cy="30%" r="85%">' +
    '<stop offset="0%" stop-color="' + o.body1 + '"/><stop offset="62%" stop-color="' + o.body2 + '"/><stop offset="100%" stop-color="' + o.body3 + '"/></radialGradient>' +
    '<radialGradient id="' + ig + '" cx="42%" cy="38%" r="80%">' +
    '<stop offset="0%" stop-color="' + o.iris1 + '"/><stop offset="100%" stop-color="' + o.iris2 + '"/></radialGradient></defs>' +
    '<g class="c-ring">' + nodeSvg + '</g><g class="c-sway">' + hornSvg + antSvg + '</g><g class="c-body">' +
    '<ellipse cx="72" cy="188" rx="20" ry="8" fill="' + o.body3 + '"/><ellipse cx="128" cy="188" rx="20" ry="8" fill="' + o.body3 + '"/>' +
    '<path d="M100 44 C146 44 172 82 172 124 C172 164 140 186 100 186 C60 186 28 164 28 124 C28 82 54 44 100 44 Z" fill="url(#' + g + ')"/>' +
    '<ellipse cx="70" cy="82" rx="30" ry="18" fill="rgba(255,255,255,.20)" transform="rotate(-24 70 82)"/>' +
    '<g class="c-eye"><path d="M48 112 Q100 74 152 112 Q100 148 48 112 Z" fill="#f2eaff"/>' +
    '<clipPath id="ec' + uid + '"><path d="M48 112 Q100 74 152 112 Q100 148 48 112 Z"/></clipPath>' +
    '<g clip-path="url(#ec' + uid + ')"><circle cx="100" cy="111" r="27" fill="url(#' + ig + ')"/>' +
    '<circle cx="100" cy="111" r="13" fill="#12041f"/><circle cx="100" cy="111" r="6.5" fill="' + o.glow + '"/>' +
    '<circle cx="91" cy="101" r="4" fill="#fff" opacity=".95"/></g></g>' +
    '<path d="M48 112 Q100 74 152 112" fill="none" stroke="' + o.glow + '" stroke-width="3.4" stroke-linecap="round"/>' +
    spotSvg + '</g></svg>';
}
$$("[data-creature]").forEach(el => {
  const kind = el.getAttribute("data-creature");
  if (kind === "parent") el.innerHTML = creatureSVG({ size: 240, label: "Parent mind creature with three horns and a synapse ring", body1: "#c084fc", body2: "#7c2bd6", body3: "#3d0a6e", iris1: "#ff7ae2", iris2: "#8b1e9e", glow: "#a8f750", horns: 3, spots: 5, nodes: 8 });
  if (kind === "child") el.innerHTML = creatureSVG({ size: 150, label: "Small Noet worker creature with one antenna", body1: "#f0abfc", body2: "#a63dd6", body3: "#54107e", iris1: "#ff9ecf", iris2: "#b01e6e", glow: "#35e0ff", antennae: 1, spots: 3, nodes: 0 });
  if (kind === "merged") el.innerHTML = creatureSVG({ size: 205, label: "Merged Noet with two antennae and a bright synapse ring", body1: "#a5f3fc", body2: "#6d28d9", body3: "#2e1065", iris1: "#a8f750", iris2: "#2f7a12", glow: "#ff4fd8", antennae: 2, horns: 1, spots: 7, nodes: 10 });
});

/* gene lab simulator */
const GENES = {
  cortex: { label: "Cortex", options: ["Scout", "Weaver", "Keeper", "Oracle", "Builder", "Herald"] },
  synapse: { label: "Synapse", options: ["Swift", "Steady", "Deep"] },
  memory: { label: "Memory", options: ["Echo", "Archive", "Storm"] },
  aura: { label: "Aura", options: ["Violet", "Magenta", "Lime", "Cyan", "Rose"] },
  instinct: { label: "Instinct", options: ["Calm", "Curious", "Wild"] },
  voice: { label: "Voice", options: ["Whisper", "Chorus", "Thunder"] }
};
const ROLE_INFO = {
  Scout: { base: 300, job: "Scout Noet: scans epochs first, earns speed bonus on fresh fee flow" },
  Weaver: { base: 340, job: "Weaver Noet: links synapses across a colony, lifts nearby worker output" },
  Keeper: { base: 320, job: "Keeper Noet: guards memory shards, steadies rewards across quiet epochs" },
  Oracle: { base: 380, job: "Oracle Noet: reads vote signals early, carries extra epoch weight" },
  Builder: { base: 350, job: "Builder Noet: grows colony capacity, compounds merge value" },
  Herald: { base: 310, job: "Herald Noet: amplifies rental demand, boosts pairing visibility" }
};
const AURA_COLS = {
  Violet: ["#c084fc", "#7c2bd6", "#3d0a6e", "#a8f750"],
  Magenta: ["#f9a8e8", "#d633b8", "#6e0a54", "#35e0ff"],
  Lime: ["#d9f99d", "#65a30d", "#2c4a08", "#ff4fd8"],
  Cyan: ["#a5f3fc", "#0891b2", "#083f52", "#a8f750"],
  Rose: ["#fecdd3", "#e11d78", "#5e0a30", "#35e0ff"]
};
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function readParent(prefix) {
  const out = {};
  Object.keys(GENES).forEach(k => { const el = $("#" + prefix + "-" + k); out[k] = el ? el.value : GENES[k].options[0]; });
  return out;
}
function breedChild(a, b) {
  const seed = hashSeed("noetica|" + Object.values(a).join(",") + "|" + Object.values(b).join(","));
  const rnd = mulberry(seed);
  const child = {}, mutated = [];
  Object.keys(GENES).forEach(k => {
    const roll = rnd();
    if (roll < 0.46) child[k] = a[k];
    else if (roll < 0.92) child[k] = b[k];
    else {
      const pool = GENES[k].options.filter(v => v !== a[k] && v !== b[k]);
      child[k] = pool.length ? pool[Math.floor(rnd() * pool.length)] : a[k];
      if (child[k] !== a[k] && child[k] !== b[k]) mutated.push(k);
    }
  });
  const pts = { Swift: 150, Steady: 105, Deep: 185, Echo: 80, Archive: 140, Storm: 170, Calm: 60, Curious: 110, Wild: 155, Whisper: 55, Chorus: 115, Thunder: 165 };
  let power = ROLE_INFO[child.cortex].base + pts[child.synapse] + pts[child.memory] + pts[child.instinct] + pts[child.voice];
  let synergy = "";
  if (child.cortex === "Scout" && child.synapse === "Swift") { power += 70; synergy = "Scout + Swift synergy"; }
  if (child.cortex === "Oracle" && child.voice === "Thunder") { power += 70; synergy = "Oracle + Thunder synergy"; }
  if (child.cortex === "Keeper" && child.memory === "Archive") { power += 70; synergy = "Keeper + Archive synergy"; }
  if (child.cortex === "Weaver" && child.memory === "Echo") { power += 70; synergy = "Weaver + Echo synergy"; }
  power += mutated.length * 45;
  power = Math.max(120, Math.min(999, Math.round(power * 0.86 * (0.94 + rnd() * 0.1))));
  const rarity = mutated.length >= 2 || power >= 930 ? "Mythic Mind"
    : mutated.length === 1 || power >= 820 ? "Epic"
    : power >= 700 ? "Rare" : power >= 560 ? "Uncommon" : "Common";
  const pre = ["No", "Syn", "Mem", "Cor", "Aur", "Vox", "Ech", "Lum", "Nex", "Ond", "Vel", "Iri"];
  const mid = ["a", "e", "i", "o", "ae", "ia"];
  const suf = ["et", "on", "is", "ar", "une", "ix", "ora", "en"];
  const name = pre[Math.floor(rnd() * pre.length)] + mid[Math.floor(rnd() * mid.length)] + suf[Math.floor(rnd() * suf.length)];
  return { child, mutated, power, rarity, name, synergy };
}
function renderChild(res) {
  const stage = $("#lab-stage"); if (!stage) return;
  const cols = AURA_COLS[res.child.aura];
  stage.innerHTML = creatureSVG({
    size: 178, label: "Simulated child Noet named " + res.name,
    body1: cols[0], body2: cols[1], body3: cols[2],
    iris1: "#ff7ae2", iris2: "#8b1e9e", glow: cols[3],
    antennae: { Whisper: 1, Chorus: 2, Thunder: 3 }[res.child.voice],
    horns: { Calm: 0, Curious: 1, Wild: 3 }[res.child.instinct],
    spots: { Echo: 3, Archive: 5, Storm: 7 }[res.child.memory],
    nodes: res.mutated.length ? 6 : 0
  });
  $("#lab-child-name").textContent = res.name;
  $("#lab-child-role").textContent = res.rarity + " · " + ROLE_INFO[res.child.cortex].job.split(":")[0];
  $("#lab-child-job").textContent = ROLE_INFO[res.child.cortex].job + (res.synergy ? ". " + res.synergy + " active." : ".");
  $("#lab-power-num").textContent = res.power;
  requestAnimationFrame(() => { $("#lab-power-fill").style.width = (res.power / 999 * 100) + "%"; });
  $("#lab-genes").innerHTML = Object.keys(GENES).map(k =>
    '<span class="' + (res.mutated.includes(k) ? "mut" : "") + '">' + GENES[k].label + " <b>" + res.child[k] + "</b>" +
    (res.mutated.includes(k) ? " ✦ mutation" : "") + "</span>").join("");
  const shareBtn = $("#lab-share");
  if (shareBtn) shareBtn.setAttribute("data-share",
    "My simulated Noet " + res.name + " rolled " + res.power + " power as a " + res.child.cortex + " in Gene Lab. Mind creatures by @noetica_ink on @inkonchain. Every Noet works.");
  if (!reduced) {
    const box = $(".lab-result");
    for (let i = 0; i < 22; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      s.style.background = ["#a8f750", "#ff4fd8", "#35e0ff", "#ffb7e6"][i % 4];
      s.style.left = "50%"; s.style.top = "38%";
      box.appendChild(s);
      const ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 130;
      s.animate([
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(" + Math.cos(ang) * dist + "px," + (Math.sin(ang) * dist - 40) + "px) scale(.2)", opacity: 0 }
      ], { duration: 750 + Math.random() * 500, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = () => s.remove();
    }
  }
}
const breedBtn = $("#breed-btn");
if (breedBtn) {
  const run = () => renderChild(breedChild(readParent("pa"), readParent("pb")));
  breedBtn.addEventListener("click", run);
  const randomBtn = $("#random-btn");
  if (randomBtn) randomBtn.addEventListener("click", () => {
    ["pa", "pb"].forEach(p => Object.keys(GENES).forEach(k => {
      const el = $("#" + p + "-" + k), opts = GENES[k].options;
      el.value = opts[Math.floor(Math.random() * opts.length)];
    }));
    run();
  });
  run();
}

/* waitlist */
const wlForm = $("#waitlist-form");
if (wlForm) {
  const wlStartedAt = Date.now();
  const msg = $("#wl-msg"), submit = $("#wl-submit");
  /* server challenge nonce: one-time, IP-bound, real fill-time check */
  let wlNonce = null, wlNonceAt = 0, wlMinFill = 3000;
  const fetchChallenge = async () => {
    try {
      const r = await fetch(API_BASE + "/waitlist/challenge");
      const j = await r.json();
      if (j && j.ok && j.nonce) { wlNonce = j.nonce; wlNonceAt = Date.now(); wlMinFill = j.minFillMs || 3000; }
    } catch (_) { /* submit path retries */ }
  };
  fetchChallenge();
  const show = (kind, html) => { msg.className = "form-msg show " + kind; msg.innerHTML = html; };
  wlForm.addEventListener("submit", async e => {
    e.preventDefault();
    const wallet = $("#wl-wallet").value.trim();
    const handleRaw = $("#wl-x").value.trim().replace(/^@/, "");
    const honeypot = $("#wl-website").value;
    if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      show("err", "Wallet address looks invalid. Paste a full EVM address starting with 0x, 42 characters long.");
      $("#wl-wallet").focus(); return;
    }
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handleRaw)) {
      show("err", "X handle is required. Use letters, numbers, underscores only, 15 characters max.");
      $("#wl-x").focus(); return;
    }
    submit.disabled = true;
    const original = submit.textContent;
    submit.textContent = "Joining…";
    try {
      if (!wlNonce) await fetchChallenge();
      const waitMs = wlMinFill + 250 - (Date.now() - wlNonceAt);
      if (wlNonce && waitMs > 0) await new Promise(r => setTimeout(r, waitMs));
      const res = await fetch(API_BASE + "/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet, xHandle: "@" + handleRaw, honeypot, startedAt: wlStartedAt, nonce: wlNonce })
      });
      let data = {};
      try { data = await res.json(); } catch (_) { data = {}; }
      if (res.ok) {
        const pos = data.position ?? data.queueNumber ?? data.queue_position ?? data.number ?? data.rank;
        const status = data.status === "already" ? "Wallet already holds a waitlist spot." : "Waitlist spot secured.";
        show("ok", (pos !== undefined && pos !== null
          ? 'You are in queue at<span class="queue-big">#' + pos + "</span>" + status
          : "<strong>" + status + "</strong>") +
          "<br>Wallet " + wallet.slice(0, 6) + "…" + wallet.slice(-4) + " recorded. Next: comment on pinned post from <a href=\"https://x.com/noetica_ink\" target=\"_blank\" rel=\"noopener\">@noetica_ink</a> so manual review can match wallet plus handle. Copy-paste, bot, and duplicate comments get removed. Mint 28 Dec 15:00 UTC, genesis supply 2,222, GTD free limit 1, public $1.5 limit 3.");
        wlForm.reset();
      } else {
        show("err", (data.message || data.error || "Waitlist API refused this request (HTTP " + res.status + ").") +
          " Check wallet and handle, then try again. Nothing was recorded yet.");
      }
    } catch (_) {
      show("err", "Waitlist API could not be reached just now. Connection may be down or API may still be warming up. Try again in a few minutes. Nothing was recorded yet.");
    } finally {
      wlNonce = null;
      fetchChallenge();
      submit.disabled = false;
      submit.textContent = original;
    }
  });
}

/* ===== NOETICA v2 enhancements ===== */
(function(){
  var bar=document.createElement("div");bar.id="scroll-progress";document.body.appendChild(bar);
  var nav=document.querySelector(".nav");
  addEventListener("scroll",function(){
    var h=document.documentElement, max=h.scrollHeight-h.clientHeight;
    bar.style.width=(max>0?(h.scrollTop/max)*100:0)+"%";
    if(nav)nav.classList.toggle("scrolled",h.scrollTop>30);
  },{passive:true});
  /* hero parallax lerp */
  var bg=document.querySelector(".specimen-plate"), eye=document.getElementById("eye-stage");
  var tx=0,ty=0,cx=0,cy=0;
  if(bg&&matchMedia("(prefers-reduced-motion: no-preference)").matches){
    addEventListener("pointermove",function(e){
      tx=(e.clientX/innerWidth-.5)*2; ty=(e.clientY/innerHeight-.5)*2;
    },{passive:true});
    (function loop(){
      cx+=(tx-cx)*.045; cy+=(ty-cy)*.045;
      bg.style.boxShadow=(10-cx*6)+"px "+(10-cy*5)+"px 0 rgba(30,17,51,.16)";
      /* v6 spring owns specimen transform */
      requestAnimationFrame(loop);
    })();
  }
  /* live waitlist count chip */
  var chip=document.getElementById("wl-count");
  if(chip){
    fetch("https://noetica-api.houseartbase.workers.dev/state").then(function(r){return r.json()}).then(function(j){
      var n=(j&&(j.waitlistCount!=null?j.waitlistCount:(j.count!=null?j.count:j.waitlist)));
      if(typeof n==="number")chip.textContent=n+" minds in queue";var rs=document.getElementById("rail-status");if(rs)rs.textContent="Mint closed · "+n+" in queue";
    }).catch(function(){});
  }
  /* magnetic primary CTA on fine pointers */
  if(matchMedia("(pointer:fine)").matches){
    document.querySelectorAll(".btn-lime").forEach(function(b){
      b.addEventListener("pointermove",function(e){
        var r=b.getBoundingClientRect();
        b.style.transform="translate("+((e.clientX-r.left-r.width/2)*.12)+"px,"+((e.clientY-r.top-r.height/2)*.22)+"px)";
      });
      b.addEventListener("pointerleave",function(){b.style.transform=""});
    });
  }
})();

/* ===== v6 living motion: stagger, creature tilt, split bar, scroll parallax ===== */
(function(){
  /* stagger reveal children inside grids and rails */
  $$(".loop, .grid, .faq, .split-legend").forEach(function(group){
    Array.from(group.children).forEach(function(el, i){
      el.style.setProperty("--d", Math.min(i, 7) * 0.09 + "s");
    });
  });
  $$(".loop-step, .card, .creature-card").forEach(function(el){
    if (!el.classList.contains("reveal")) { el.classList.add("reveal"); io.observe(el); }
  });
  var split = $(".split-bar");
  if (split) new IntersectionObserver(function(en){
    if (en[0].isIntersecting) split.classList.add("in");
  }, { threshold: .35 }).observe(split);
  if (reduced) { if (split) split.classList.add("in"); return; }
  /* creature stages tilt toward pointer, spring back on leave */
  $$(".creature-card .stage, .lab-result .stage").forEach(function(stageEl){
    var svg = null, tx = 0, ty = 0, cx = 0, cy = 0, raf = null, hovering = false;
    function loop(){
      raf = null;
      svg = stageEl.querySelector("svg");
      cx += (tx - cx) * .09; cy += (ty - cy) * .09;
      if (svg) svg.style.transform =
        "perspective(700px) rotateY(" + cx.toFixed(2) + "deg) rotateX(" + cy.toFixed(2) + "deg) translateY(" +
        (-Math.abs(cx) * .35).toFixed(2) + "px)";
      if (hovering || Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05) raf = requestAnimationFrame(loop);
    }
    function kick(){ if (!raf) raf = requestAnimationFrame(loop); }
    stageEl.addEventListener("pointermove", function(e){
      if (e.pointerType === "touch") return;
      var r = stageEl.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 16;
      ty = -((e.clientY - r.top) / r.height - .5) * 13;
      hovering = true; kick();
    }, { passive: true });
    stageEl.addEventListener("pointerleave", function(){ hovering = false; tx = 0; ty = 0; kick(); });
  });
  /* gentle scroll parallax on specimen plate and page heroes, transform only */
  var plate = $(".specimen"), heroes = $$(".page-hero .wrap");
  var ticking = false;
  function onScroll(){
    if (ticking) return; ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var y = scrollY;
      if (plate && y < innerHeight * 1.2) plate.style.translate = "0 " + (y * .045).toFixed(1) + "px";
      heroes.forEach(function(h){ if (y < innerHeight) h.style.translate = "0 " + (y * .06).toFixed(1) + "px"; });
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
})();

/* v9 roadmap countdown + cookie consent */
(function(){
  var TOKEN = Date.parse("2026-12-28T12:00:00Z"), SNAP = Date.parse("2026-12-28T14:00:00Z"), MINT = Date.parse("2026-12-28T15:00:00Z");
  function pad(n){ return (n<10?"0":"")+n; }
  function left(t){ var d=t-Date.now(); if(d<=0) return null; var s=Math.floor(d/1000);
    return pad(Math.floor(s/3600))+":"+pad(Math.floor(s%3600/60))+":"+pad(s%60); }
  var ct=document.getElementById("cd-token"), cm=document.getElementById("cd-mint");
  var nodes=[].slice.call(document.querySelectorAll(".rmap-node"));
  var detail=document.getElementById("rmap-detail");
  function statusFor(i){ var now=Date.now();
    if(i===0) return now>=TOKEN?"Live":"Scheduled";
    if(i===1) return now>=SNAP?"Done":(now>=TOKEN?"Next":"Scheduled");
    if(i===2) return now>=MINT?"Live":(now>=SNAP?"Next":"Scheduled");
    return "Next phase"; }
  function tick(){
    if(ct){ var a=left(TOKEN); ct.textContent=a||"LIVE"; ct.parentNode.classList.toggle("live",!a); }
    if(cm){ var b=left(MINT); cm.textContent=b||"LIVE"; cm.parentNode.classList.toggle("live",!b); }
    nodes.forEach(function(n,i){ var st=n.querySelector(".st"); if(st) st.textContent=statusFor(i);
      n.classList.toggle("done",(i===0&&Date.now()>=TOKEN)||(i===1&&Date.now()>=SNAP)||(i===2&&Date.now()>=MINT)); });
    var rail=document.getElementById("rail-status");
    if(rail && !rail.dataset.v9){ rail.dataset.v9=1; }
    if(rail){ var now=Date.now();
      rail.textContent = now>=MINT ? "$NOET live · Mint live" : now>=TOKEN ? "$NOET live · Mint 15:00 UTC" : "$NOET 12:00 UTC · Mint 15:00 UTC"; }
  }
  if(ct||cm||nodes.length){ tick(); setInterval(tick,1000); }
  function select(n){ nodes.forEach(function(x){x.classList.toggle("on",x===n); x.setAttribute("aria-pressed",x===n?"true":"false");});
    if(detail) detail.innerHTML="<h3>"+n.dataset.title+"</h3><p>"+n.dataset.body+"</p>"; }
  nodes.forEach(function(n){ n.addEventListener("click",function(){ select(n); }); });
  if(nodes.length) select(nodes[0]);
  var track=document.querySelector(".rmap-track");
  if(track){ var down=false,sx=0,sl=0,moved=false;
    track.addEventListener("pointerdown",function(e){down=true;moved=false;sx=e.clientX;sl=track.scrollLeft;track.classList.add("dragging");});
    addEventListener("pointermove",function(e){ if(!down) return; var dx=e.clientX-sx; if(Math.abs(dx)>6) moved=true; track.scrollLeft=sl-dx; },{passive:true});
    addEventListener("pointerup",function(){ down=false; track.classList.remove("dragging"); });
    track.addEventListener("click",function(e){ if(moved){ e.stopPropagation(); e.preventDefault(); moved=false; } },true);
  }
  /* cookie consent: one preference cookie, no tracking */
  var KEY="noetica_consent";
  function read(){ try{ var v=localStorage.getItem(KEY); if(v) return v; }catch(e){}
    var m=document.cookie.match(/(?:^|;\s*)noetica_consent=(yes|no)/); return m?m[1]:null; }
  var bar=document.getElementById("cookie-bar");
  if(bar && !read()){ setTimeout(function(){ bar.classList.add("show"); },900); }
  function save(v){ try{ localStorage.setItem(KEY,v); }catch(e){}
    document.cookie="noetica_consent="+v+"; path=/; max-age=15552000; SameSite=Lax";
    if(bar) bar.classList.remove("show"); }
  var yes=document.getElementById("cb-yes"), no=document.getElementById("cb-no");
  if(yes) yes.addEventListener("click",function(){ save("yes"); });
  if(no) no.addEventListener("click",function(){ save("no"); });
})();
