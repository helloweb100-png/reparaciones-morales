/* ==========================================================================
   REPARACIONES MORALES · script.js (vanilla, sin dependencias)
   ========================================================================== */

// Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos).
const WHATSAPP_NUMBER = "522284145203";

(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const root = document.documentElement;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = mqReduce.matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const wide = window.matchMedia("(min-width: 900px)");
  let vh = window.innerHeight, vw = window.innerWidth;
  let readyFlag = false;

  /* ---------- WhatsApp: todos los [data-wa] ---------- */
  function setupWhatsApp() {
    const num = String(WHATSAPP_NUMBER || "").replace(/\D/g, "");
    if (!num) {
      const f = $("#waFloat"); if (f) f.classList.add("no-wa");
      const form = $("#form"); if (form) form.classList.add("no-wa");
      return;
    }
    $$("[data-wa]").forEach((a) => {
      a.href = "https://wa.me/" + num + "?text=" + encodeURIComponent(a.dataset.wa);
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---------- Cargador ---------- */
  const loader = $("#loader");
  function startLoader() {
    if (!loader) return ready();
    const t0 = performance.now();
    const num = $("#ldNum");
    let loaded = document.readyState === "complete";
    let done = false;
    window.addEventListener("load", () => { loaded = true; });
    function finish() {
      if (done) return; done = true;
      if (num) num.textContent = "100";
      loader.classList.add("is-out");
      ready();
      setTimeout(() => loader.classList.add("is-done"), 700);
    }
    (function tick() {
      const t = performance.now() - t0;
      if (num) num.textContent = String(Math.min(100, Math.round((t / 1600) * 100)));
      if (t >= 1800 || (loaded && t >= 1300)) return finish();
      requestAnimationFrame(tick);
    })();
    setTimeout(finish, 1900); // respaldo si rAF se pausa
  }
  function ready() {
    if (readyFlag) return;
    readyFlag = true;
    document.body.classList.add("ready");
    heroT0 = performance.now();
    $$(".reveal--hero, [data-hero]").forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Titulares por palabras ---------- */
  function splitWords(el) {
    let i = 0;
    (function walk(node) {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const parts = ch.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const s = document.createElement("span"); s.textContent = p;
            s.style.setProperty("--i", i++);
            w.appendChild(s); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName.toLowerCase() !== "svg") {
          walk(ch);
        }
      });
    })(el);
  }
  $$("[data-split]").forEach(splitWords);

  /* ---------- Revelados con respaldo por geometría ---------- */
  const revealEls = $$(".reveal, [data-split]");
  const isHero = (el) => el.classList.contains("reveal--hero") || el.hasAttribute("data-hero");
  function reveal(el) { el.classList.add("is-in"); }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && (!isHero(e.target) || readyFlag)) { reveal(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => { if (!isHero(el)) io.observe(el); });
  }
  function geometryReveal() {
    revealEls.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      if (isHero(el) && !readyFlag) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) reveal(el);
    });
  }
  setTimeout(geometryReveal, 2000);
  setTimeout(() => revealEls.forEach(reveal), 4500); // último respaldo: nada queda oculto

  /* ---------- Imágenes que fallan: se muestra el degradado de respaldo ---------- */
  function imgFail(img) { img.style.visibility = "hidden"; img.classList.add("img-failed"); }
  $$("img").forEach((img) => {
    img.addEventListener("error", () => imgFail(img));
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src") && img.src.indexOf("assets/") === -1) imgFail(img);
  });

  /* ---------- Header, progreso, menú ---------- */
  const hdr = $("#hdr"), burger = $("#burger"), menu = $("#menu");
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    root.classList.toggle("menu-open", open);
  }
  if (burger) burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  if (menu) menu.addEventListener("click", (e) => { if (e.target.closest("a") || e.target === menu) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Cursor personalizado y botones magnéticos ---------- */
  const cDot = $(".cur-dot"), cRing = $(".cur-ring");
  let mx = vw / 2, my = vh / 2, rx = mx, ry = my, cursorOn = false;
  if (finePointer && !reduced) {
    window.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (!cursorOn) { cursorOn = true; root.classList.add("has-cursor"); rx = mx; ry = my; }
      const t = e.target.closest ? e.target : null;
      const over = t && t.closest("a,button,summary,[role='slider']");
      const cta = t && t.closest(".btn-cta");
      const field = t && t.closest("input,textarea");
      if (cRing) {
        cRing.classList.toggle("is-link", !!over && !cta);
        cRing.classList.toggle("is-cta", !!cta);
        cRing.style.opacity = field ? "0" : "1";
      }
      if (cDot) cDot.style.opacity = field ? "0" : "1";
    }, { passive: true });
    $$(".magnetic").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        const x = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
        const y = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
        b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      b.addEventListener("mouseleave", () => { b.style.transform = ""; });
    });
  }

  /* ---------- Índice de sección ---------- */
  const secs = $$("[data-sec]");
  const secNum = $("#secNum"), secName = $("#secName");
  let curSec = -1;
  function updateSecIndex() {
    let idx = 0;
    const mid = vh * 0.45;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) idx = i; });
    if (idx !== curSec && secNum) {
      curSec = idx;
      secNum.textContent = String(idx + 1).padStart(2, "0") + " / " + String(secs.length).padStart(2, "0");
      secName.textContent = secs[idx].dataset.sec;
    }
  }

  /* ---------- Hero: esquirlas de vidrio (canvas) ---------- */
  const hero = $("#hero") || $("#inicio");
  const canvas = $("#shards");
  const stage = $("#phoneStage");
  let heroT0 = performance.now();
  let heroVisible = true;
  const shards = [];
  let cctx = null, cw = 0, ch = 0, dpr = 1;
  const COLORS = ["rgba(47,140,255,", "rgba(92,225,255,", "rgba(255,255,255,", "rgba(242,107,29,"];
  function sizeCanvas() {
    if (!canvas || !hero) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = hero.clientWidth; ch = hero.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    cctx = canvas.getContext("2d");
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function initShards() {
    if (!canvas || !hero) return;
    sizeCanvas();
    const n = wide.matches ? 80 : 36;
    shards.length = 0;
    for (let i = 0; i < n; i++) {
      const sides = 3 + Math.floor(Math.random() * 3);
      const pts = [];
      const rad = 5 + Math.random() * 12;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2 + Math.random() * 0.6;
        const rr = rad * (0.5 + Math.random() * 0.7);
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      shards.push({
        x: Math.random() * cw, y: Math.random() * ch,
        hx: Math.random() * cw, hy: Math.random() * ch,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.012,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        a: 0.12 + Math.random() * 0.32, pts
      });
    }
  }
  function drawShards(now) {
    if (!cctx) return;
    cctx.clearRect(0, 0, cw, ch);
    const cyc = ((now - heroT0) % 9000) / 1000;
    // atracción hacia el teléfono entre 2.5 s y 5.5 s
    let pull = 0;
    if (cyc > 2.5 && cyc < 5.5) pull = Math.sin(((cyc - 2.5) / 3) * Math.PI);
    let tx = cw * (wide.matches ? 0.75 : 0.5), ty = ch * (wide.matches ? 0.5 : 0.72);
    if (stage) {
      const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      tx = sr.left + sr.width / 2 - hr.left; ty = sr.top + sr.height / 2 - hr.top;
    }
    for (const s of shards) {
      s.hx += s.vx; s.hy += s.vy; s.rot += s.vr;
      if (s.hx < -20) s.hx = cw + 20; if (s.hx > cw + 20) s.hx = -20;
      if (s.hy < -20) s.hy = ch + 20; if (s.hy > ch + 20) s.hy = -20;
      const ang = s.rot + pull * 3;
      const k = pull * 0.85;
      let x = lerp(s.hx, tx + Math.cos(s.rot * 3) * 60, k);
      let y = lerp(s.hy, ty + Math.sin(s.rot * 3) * 90, k);
      // el puntero las repele
      const dx = x - (mx - hero.getBoundingClientRect().left), dy = y - (my - hero.getBoundingClientRect().top);
      const d2 = dx * dx + dy * dy;
      if (finePointer && d2 < 14000) { const d = Math.sqrt(d2) || 1; const f = (1 - d / 118) * 46; x += (dx / d) * f; y += (dy / d) * f; }
      cctx.save();
      cctx.translate(x, y); cctx.rotate(ang);
      cctx.beginPath();
      s.pts.forEach((p, i) => (i ? cctx.lineTo(p[0], p[1]) : cctx.moveTo(p[0], p[1])));
      cctx.closePath();
      cctx.fillStyle = s.c + (s.a * (0.7 + pull * 0.6)).toFixed(3) + ")";
      cctx.fill();
      cctx.strokeStyle = "rgba(255,255,255," + (s.a * 0.7).toFixed(3) + ")";
      cctx.lineWidth = 0.8; cctx.stroke();
      cctx.restore();
    }
  }
  if (canvas && hero && "IntersectionObserver" in window) {
    new IntersectionObserver((en) => { heroVisible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  }
  if (canvas) {
    initShards();
    if (reduced) { shards.forEach((s) => { s.vx = s.vy = s.vr = 0; }); drawShards(0); }
  }

  /* ---------- Parallax de puntero del teléfono ---------- */
  let ptx = 0, pty = 0, ctx_ = 0, cty_ = 0;
  if (finePointer && !reduced && hero) {
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      ptx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener("mouseleave", () => { ptx = 0; pty = 0; });
  }

  /* ---------- Cinta de marcas (marquee ligado al scroll) ---------- */
  const rows = $$(".mq").map((el) => ({
    el, track: $(".mq-track", el), dir: Number(el.dataset.dir) || -1, x: 0, w: 0
  }));
  function measureMq() { rows.forEach((r) => { const s = $(".mq-set", r.track); r.w = s ? s.getBoundingClientRect().width : 0; }); }
  let skew = 0;
  function updateMq(vel) {
    if (reduced) return;
    skew = lerp(skew, clamp(vel * 0.12, -6, 6), 0.1);
    rows.forEach((r) => {
      if (!r.w) return;
      r.x += r.dir * (1.1 + Math.abs(vel) * 0.35);
      if (r.dir < 0 && r.x <= -r.w) r.x += r.w;
      if (r.dir > 0 && r.x >= 0) r.x -= r.w;
      r.track.style.transform = "translate3d(" + r.x.toFixed(2) + "px,0,0)";
      r.el.style.setProperty("--sk", (skew * r.dir * -1).toFixed(2) + "deg");
    });
  }
  // ancla inicial para dirección derecha
  function initMq() { measureMq(); rows.forEach((r) => { r.x = r.dir > 0 ? -r.w : 0; }); }

  /* ---------- Slider antes / después ---------- */
  const ba = $("#ba"), baHandle = $("#baHandle");
  let baPos = 50, baUser = false, baDemoDone = false;
  function setBa(p, fromUser) {
    baPos = clamp(p, 0, 100);
    if (ba) ba.style.setProperty("--pos", baPos.toFixed(2) + "%");
    if (baHandle) baHandle.setAttribute("aria-valuenow", String(Math.round(baPos)));
    if (fromUser) baUser = true;
  }
  if (ba && baHandle) {
    let drag = false;
    const posFrom = (e) => { const r = ba.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    ba.addEventListener("pointerdown", (e) => { drag = true; ba.setPointerCapture && ba.setPointerCapture(e.pointerId); setBa(posFrom(e), true); });
    ba.addEventListener("pointermove", (e) => { if (drag) setBa(posFrom(e), true); });
    const end = () => { drag = false; };
    ba.addEventListener("pointerup", end); ba.addEventListener("pointercancel", end);
    baHandle.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 4;
      if (e.key === "ArrowLeft") { e.preventDefault(); setBa(baPos - step, true); }
      if (e.key === "ArrowRight") { e.preventDefault(); setBa(baPos + step, true); }
      if (e.key === "Home") { e.preventDefault(); setBa(0, true); }
      if (e.key === "End") { e.preventDefault(); setBa(100, true); }
    });
    function demo() {
      if (baDemoDone || reduced) { baDemoDone = true; return; }
      baDemoDone = true;
      const t0 = performance.now(), D = 2400;
      const keys = [[0, 50], [0.3, 12], [0.7, 88], [1, 50]];
      (function step(now) {
        if (baUser) return;
        const t = clamp((now - t0) / D, 0, 1);
        let a = keys[0], b = keys[1];
        for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
        const k = smooth(0, 1, (t - a[0]) / (b[0] - a[0] || 1));
        setBa(lerp(a[1], b[1], k));
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { demo(); o.disconnect(); } }, { threshold: 0.4 }).observe(ba);
    } else demo();
  }
  function baFollow() {
    if (!ba || baUser || !baDemoDone || reduced) return;
    const r = ba.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const t = clamp((vh - r.top) / (vh + r.height), 0, 1);
    setBa(lerp(baPos, 30 + t * 40, 0.04));
  }

  /* ---------- Tarjetas apiladas de servicios ---------- */
  const cards = $$(".svc-card");
  function updateCards() {
    cards.forEach((c, i) => {
      const nx = cards[i + 1];
      let d = 0;
      if (nx) {
        const stickNext = 84 + (i + 1) * 14;
        const nt = nx.getBoundingClientRect().top;
        d = clamp((vh * 0.92 - nt) / (vh * 0.92 - stickNext), 0, 1);
      }
      c.style.setProperty("--depth", d.toFixed(3));
    });
    // parallax de fotos
    $$(".art-img, .gm-card--photo img").forEach((im) => {
      const r = im.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const t = ((r.top + r.height / 2) / vh - 0.5) * 2;
      im.style.setProperty("--ap", clamp(t, -1, 1).toFixed(3));
    });
  }

  /* ---------- Escenas (motor único) ---------- */
  const scenes = $$("[data-scene]").map((el) => ({ el, type: el.dataset.scene, p: 0, last: -1 }));
  const rlSteps = $$(".rl-step"), rlDots = $$(".rl-dots span"), rlMin = $("#rlMin");
  const stepTh = [0, 0.2, 0.45, 0.7, 0.9];
  let rlActive = -1;
  const lkStage = $("#lkStage"), lkDigits = $("#lkDigits"), lkSparks = $("#lkSparks");
  let lkOpen = true, dgTimer = 0;
  const gmRail = $("#gmRail"), gamerScene = $("#gamer");
  const tlMedia = $(".tl-media");

  // Candado: dígitos y chispas generados por JS
  if (lkDigits) {
    for (let i = 0; i < 12; i++) {
      const s = document.createElement("span"); s.className = "dg";
      s.style.setProperty("--a", i * 30 + "deg"); s.textContent = "0"; lkDigits.appendChild(s);
    }
  }
  if (lkSparks) {
    for (let i = 0; i < 24; i++) { const s = document.createElement("i"); s.style.setProperty("--a", i * 15 + "deg"); lkSparks.appendChild(s); }
  }
  function lkScramble(open) {
    $$(".dg", lkDigits).forEach((d) => { d.textContent = open ? "0" : String(Math.floor(Math.random() * 10)); });
  }

  function applyScene(s) {
    const el = s.el, p = s.p;
    el.style.setProperty("--p", p.toFixed(4));
    if (s.type === "reloj") {
      const explode = smooth(0.15, 0.4, p) * (1 - smooth(0.65, 0.85, p));
      const turn = smooth(0.7, 0.95, p);
      const glassOut = smooth(0.2, 0.45, p);
      const newIn = smooth(0.45, 0.7, p);
      el.style.setProperty("--explode", explode.toFixed(4));
      el.style.setProperty("--turn", turn.toFixed(4));
      el.style.setProperty("--glassOut", glassOut.toFixed(4));
      el.style.setProperty("--newIn", newIn.toFixed(4));
      el.style.setProperty("--ring", p.toFixed(4));
      el.style.setProperty("--roff", (100 * (1 - p)).toFixed(2));
      if (rlMin) rlMin.textContent = String(Math.round(p * 100)).padStart(2, "0");
      let a = 0; stepTh.forEach((t, i) => { if (p >= t) a = i; });
      if (a !== rlActive) {
        rlActive = a;
        rlSteps.forEach((st, i) => st.classList.toggle("is-active", i === a));
        rlDots.forEach((d, i) => d.classList.toggle("on", i === a));
      }
      el.classList.toggle("is-end", p >= 0.9);
    } else if (s.type === "taller") {
      const e = smooth(0, 0.55, p);
      if (tlMedia) {
        tlMedia.style.clipPath = "inset(" + ((1 - e) * 14).toFixed(2) + "% round " + ((1 - e) * 40).toFixed(1) + "px)";
        const img = tlMedia.querySelector("img");
        if (img) img.style.transform = "scale(" + (1.15 - 0.15 * e).toFixed(4) + ")";
      }
      el.classList.toggle("is-text", p > 0.42);
    } else if (s.type === "lock") {
      const lp = smooth(0.1, 0.6, p);
      el.style.setProperty("--lp", lp.toFixed(4));
      const open = p > 0.7;
      if (open !== lkOpen && lkStage) {
        lkOpen = open;
        lkStage.classList.toggle("is-open", open);
        lkScramble(open);
        if (open) { lkStage.classList.remove("burst"); void lkStage.offsetWidth; lkStage.classList.add("burst"); }
        else lkStage.classList.remove("burst");
      }
      if (!open) {
        const now = performance.now();
        if (now - dgTimer > 90) { dgTimer = now; lkScramble(false); }
      }
    } else if (s.type === "gamer") {
      if (gmRail && wide.matches) {
        const vp = gmRail.parentElement;
        const max = Math.max(0, gmRail.scrollWidth - vp.clientWidth);
        gmRail.style.transform = "translate3d(" + (-p * max).toFixed(1) + "px,0,0)";
      } else if (gmRail) gmRail.style.transform = "";
    }
  }
  function finalizeScenesStatic() {
    scenes.forEach((s) => {
      s.el.style.setProperty("--p", "1");
      if (s.type === "gamer" && gmRail) gmRail.style.transform = "";
    });
  }

  /* ---------- Contadores de las bento ---------- */
  const counters = $$("[data-count]");
  const counted = new WeakSet();
  function runCount(el) {
    if (counted.has(el)) return; counted.add(el);
    const end = Number(el.dataset.count); if (!end) return;
    if (reduced) { el.textContent = end; return; }
    const t0 = performance.now(), D = 1400;
    (function st(now) {
      const t = clamp((now - t0) / D, 0, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(st); else el.textContent = end;
    })(t0);
  }
  function checkCounters() {
    counters.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < vh * 0.92 && r.bottom > 0) runCount(el); });
  }

  /* ---------- Inclinación 3D de las tarjetas bento ---------- */
  if (finePointer && !reduced) {
    $$("[data-tilt]").forEach((t) => {
      t.addEventListener("mousemove", (e) => {
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
        t.style.setProperty("--rx", ((0.5 - py) * 12).toFixed(2) + "deg");
        t.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        t.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      t.addEventListener("mouseleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------- Zona gamer: haz que sigue al puntero ---------- */
  if (gamerScene && finePointer && !reduced) {
    gamerScene.addEventListener("mousemove", (e) => {
      const r = gamerScene.getBoundingClientRect();
      gamerScene.style.setProperty("--bx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      gamerScene.style.setProperty("--by", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    }, { passive: true });
  }

  /* ---------- Preguntas: acordeón animado sobre <details> ---------- */
  $$("details.faq").forEach((d) => {
    const sum = $("summary", d);
    sum.addEventListener("click", (e) => {
      e.preventDefault();
      if (d.classList.contains("is-open")) {
        d.classList.remove("is-open");
        setTimeout(() => { if (!d.classList.contains("is-open")) d.removeAttribute("open"); }, 520);
      } else {
        d.setAttribute("open", "");
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("is-open")));
      }
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $("#form");
  if (form) {
    const fNombre = $("#f-nombre"), fModelo = $("#f-modelo");
    function validate(input, msgEl, msg) {
      const ok = input.value.trim().length >= 2;
      const wrap = input.closest(".field");
      wrap.classList.toggle("invalid", !ok);
      wrap.classList.toggle("valid", ok);
      input.setAttribute("aria-invalid", String(!ok));
      msgEl.textContent = ok ? "" : msg;
      return ok;
    }
    const eN = $("#e-nombre"), eM = $("#e-modelo");
    fNombre.addEventListener("blur", () => validate(fNombre, eN, "Escribe tu nombre para saludarte."));
    fModelo.addEventListener("blur", () => validate(fModelo, eM, "Dinos la marca y el modelo de tu celular."));
    fNombre.addEventListener("input", () => { if (fNombre.closest(".field").classList.contains("invalid")) validate(fNombre, eN, "Escribe tu nombre para saludarte."); });
    fModelo.addEventListener("input", () => { if (fModelo.closest(".field").classList.contains("invalid")) validate(fModelo, eM, "Dinos la marca y el modelo de tu celular."); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const a = validate(fNombre, eN, "Escribe tu nombre para saludarte.");
      const b = validate(fModelo, eM, "Dinos la marca y el modelo de tu celular.");
      if (!a || !b) { (a ? fModelo : fNombre).focus(); return; }
      const num = String(WHATSAPP_NUMBER || "").replace(/\D/g, "");
      if (!num) return;
      const serv = (form.querySelector("input[name='servicio']:checked") || {}).value || "Cambio de pantalla";
      const extra = $("#f-msg").value.trim();
      const texto = "Hola, soy " + fNombre.value.trim() + ". Necesito: " + serv + ". Mi celular: " + fModelo.value.trim() + ". " + (extra ? extra + ". " : "") + "Quiero mi cotización.";
      const btn = $("#formBtn"), lab = btn.querySelector("span");
      const old = lab.textContent;
      lab.textContent = "Abriendo WhatsApp…";
      btn.disabled = true;
      window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
      setTimeout(() => { lab.textContent = old; btn.disabled = false; }, 3500);
    });
  }

  /* ---------- Botón flotante: globo y cercanía al footer ---------- */
  const bubble = $("#waBubble");
  if (bubble && !$("#waFloat").classList.contains("no-wa")) {
    setTimeout(() => { bubble.classList.add("show"); setTimeout(() => bubble.classList.remove("show"), 7000); }, 6000);
  }
  const footer = $("#footer");

  /* ---------- Bucle principal ---------- */
  let lastY = window.scrollY, vel = 0, hp = 0;
  const bar = $(".progress");
  function frame(now) {
    const y = window.scrollY;
    vel = lerp(vel, y - lastY, 0.2); lastY = y;
    const docH = root.scrollHeight - vh;
    if (bar) bar.style.setProperty("--sp", (docH > 0 ? clamp(y / docH, 0, 1) : 0).toFixed(4));
    if (hdr) hdr.classList.toggle("is-small", y > 40);

    // cursor
    if (cursorOn) {
      rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
      if (cDot) cDot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      if (cRing) cRing.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
    }

    // hero
    if (hero) {
      hp = clamp(y / vh, 0, 1);
      hero.style.setProperty("--hp", hp.toFixed(3));
      ctx_ = lerp(ctx_, ptx, 0.06); cty_ = lerp(cty_, pty, 0.06);
      hero.style.setProperty("--px", ctx_.toFixed(3));
      hero.style.setProperty("--py", cty_.toFixed(3));
      if (heroVisible && !reduced) drawShards(now);
    }

    updateMq(vel);
    baFollow();
    updateCards();

    // escenas cercanas
    if (!reduced) {
      scenes.forEach((s) => {
        const r = s.el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const total = r.height - vh;
        let raw = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
        if (s.type === "gamer" && !wide.matches) raw = 0;
        s.p = Math.abs(raw - s.p) < 0.0006 ? raw : lerp(s.p, raw, 0.12);
        if (Math.abs(s.p - s.last) > 0.0002 || s.last < 0) { s.last = s.p; applyScene(s); }
      });
    }

    // footer
    if (footer) {
      const r = footer.getBoundingClientRect();
      footer.style.setProperty("--fp", clamp((vh - r.top) / r.height, 0, 1).toFixed(3));
      document.body.classList.toggle("near-footer", r.top < vh - 20);
    }

    updateSecIndex();
    checkCounters();
    if (!reduced) requestAnimationFrame(frame);
  }

  /* ---------- Arranque ---------- */
  setupWhatsApp();
  initMq();
  if ("fonts" in document && document.fonts.ready) document.fonts.ready.then(() => { measureMq(); initMq(); });
  window.addEventListener("load", () => { measureMq(); initMq(); sizeCanvas(); });
  startLoader();

  if (reduced) {
    finalizeScenesStatic();
    rlSteps.forEach((st) => st.classList.add("is-active"));
    counters.forEach(runCount);
    updateSecIndex();
    frame(performance.now());
  } else {
    requestAnimationFrame(frame);
  }

  // Respaldo por geometría: scroll y resize con rAF
  let ticking = false;
  function onScrollResize() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; geometryReveal(); if (reduced) { updateSecIndex(); updateCards(); } });
  }
  window.addEventListener("scroll", onScrollResize, { passive: true });
  window.addEventListener("resize", () => {
    vh = window.innerHeight; vw = window.innerWidth;
    sizeCanvas(); initShards(); measureMq();
    onScrollResize();
  });
  // Botón volver arriba con scroll suave
  const toTop = $(".to-top");
  if (toTop) toTop.addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });
})();
