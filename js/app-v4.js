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
  let W, H, nodes = [], pointer = { x: -9999, y: -9999 }, raf = null;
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
    raf = requestAnimationFrame(frame);
  }
  resize(); addEventListener("resize", resize);
  addEventListener("pointermove", e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();

/* hero Mind Eye follows pointer, blinks */
(function mindEye() {
  const iris = $("#iris-group"), eye = $("#eye-group"), stage = $("#eye-stage");
  if (!iris || !stage) return;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener("pointermove", e => {
    const r = stage.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, m = Math.min(26, d / 14);
    tx = dx / d * m; ty = dy / d * m * .72;
  }, { passive: true });
  (function loop() {
    cx += (tx - cx) * .07; cy += (ty - cy) * .07;
    iris.setAttribute("transform", "translate(" + cx.toFixed(2) + " " + cy.toFixed(2) + ")");
    if (!reduced) requestAnimationFrame(loop);
  })();
  if (eye && !reduced) {
    (function blink() {
      setTimeout(() => {
        eye.style.transition = "transform .11s ease-in";
        eye.style.transformOrigin = "300px 300px";
        eye.style.transform = "scaleY(.06)";
        setTimeout(() => {
          eye.style.transition = "transform .2s ease-out";
          eye.style.transform = "scaleY(1)";
          blink();
        }, 130);
      }, 2600 + Math.random() * 3400);
    })();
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
  return '<svg viewBox="0 0 200 200" width="' + o.size + '" height="' + o.size + '" role="img" aria-label="' + o.label + '">' +
    '<defs><radialGradient id="' + g + '" cx="38%" cy="30%" r="85%">' +
    '<stop offset="0%" stop-color="' + o.body1 + '"/><stop offset="62%" stop-color="' + o.body2 + '"/><stop offset="100%" stop-color="' + o.body3 + '"/></radialGradient>' +
    '<radialGradient id="' + ig + '" cx="42%" cy="38%" r="80%">' +
    '<stop offset="0%" stop-color="' + o.iris1 + '"/><stop offset="100%" stop-color="' + o.iris2 + '"/></radialGradient></defs>' +
    nodeSvg + hornSvg + antSvg +
    '<ellipse cx="72" cy="188" rx="20" ry="8" fill="' + o.body3 + '"/><ellipse cx="128" cy="188" rx="20" ry="8" fill="' + o.body3 + '"/>' +
    '<path d="M100 44 C146 44 172 82 172 124 C172 164 140 186 100 186 C60 186 28 164 28 124 C28 82 54 44 100 44 Z" fill="url(#' + g + ')"/>' +
    '<ellipse cx="70" cy="82" rx="30" ry="18" fill="rgba(255,255,255,.20)" transform="rotate(-24 70 82)"/>' +
    '<path d="M48 112 Q100 74 152 112 Q100 148 48 112 Z" fill="#f2eaff"/>' +
    '<clipPath id="ec' + uid + '"><path d="M48 112 Q100 74 152 112 Q100 148 48 112 Z"/></clipPath>' +
    '<g clip-path="url(#ec' + uid + ')"><circle cx="100" cy="111" r="27" fill="url(#' + ig + ')"/>' +
    '<circle cx="100" cy="111" r="13" fill="#12041f"/><circle cx="100" cy="111" r="6.5" fill="' + o.glow + '"/>' +
    '<circle cx="91" cy="101" r="4" fill="#fff" opacity=".95"/></g>' +
    '<path d="M48 112 Q100 74 152 112" fill="none" stroke="' + o.glow + '" stroke-width="3.4" stroke-linecap="round"/>' +
    spotSvg + '</svg>';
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
      const res = await fetch(API_BASE + "/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet, xHandle: "@" + handleRaw, honeypot, startedAt: wlStartedAt })
      });
      let data = {};
      try { data = await res.json(); } catch (_) { data = {}; }
      if (res.ok) {
        const pos = data.position ?? data.queueNumber ?? data.queue_position ?? data.number ?? data.rank;
        const status = data.status === "already" ? "Wallet already holds a waitlist spot." : "Waitlist spot secured.";
        show("ok", (pos !== undefined && pos !== null
          ? 'You are in queue at<span class="queue-big">#' + pos + "</span>" + status
          : "<strong>" + status + "</strong>") +
          "<br>Wallet " + wallet.slice(0, 6) + "…" + wallet.slice(-4) + " recorded. Mint date stays TBA, watch @noetica_ink plus noetica.ink for news.");
        wlForm.reset();
      } else {
        show("err", (data.message || data.error || "Waitlist API refused this request (HTTP " + res.status + ").") +
          " Check wallet and handle, then try again. Nothing was recorded yet.");
      }
    } catch (_) {
      show("err", "Waitlist API could not be reached just now. Connection may be down or API may still be warming up. Try again in a few minutes. Nothing was recorded yet.");
    } finally {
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
      if(eye)eye.style.transform="perspective(900px) rotateY("+(cx*7)+"deg) rotateX("+(-cy*6)+"deg)";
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
