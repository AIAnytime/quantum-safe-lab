import { generateKeyPair, encryptText, decryptBlocks, modInverse, estimateCoreYears } from "./lib/rsa.js";
import { shorSteps } from "./lib/shor.js";
import { lweKeygen, lweEncrypt, lweDecrypt, lweErrorRate } from "./lib/lwe.js";
import { handshake, sealMessage, signatureDemo, rsa2048, hex, equalBytes, SIZES } from "./lib/pqc.js";
import {
  RUMOR_TIMELINE, VERDICT, RECORDS, DEADLINES, MOSCA_PRESETS, SHOR_CASES, ASK_PRESETS, FAQ, SOURCES,
} from "./data.js";

const $ = (s) => document.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";

function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, v);
  }
  for (const kid of kids) node.append(kid);
  return node;
}

function s(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function fmtMs(ms) {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`;
  if (ms < 1000) return `${ms.toFixed(ms < 10 ? 2 : 0)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function shortBig(n, keep = 18) {
  const t = n.toString();
  return t.length <= keep * 2 ? t : `${t.slice(0, keep)}...${t.slice(-keep)} (${t.length} digits)`;
}

// Staggered reveal when a group scrolls into view.
const revealer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      [...e.target.children].forEach((c, i) => setTimeout(() => c.classList.add("in"), reduceMotion ? 0 : i * 110));
      revealer.unobserve(e.target);
    }
  },
  { threshold: 0.15 },
);

/* ---------------- Hero: a live RSA-2048 modulus ---------------- */
async function hero() {
  const canvas = $("#heroCanvas");
  const ctx = canvas.getContext("2d");
  let digits = "0".repeat(617);
  try {
    const key = await rsa2048();
    digits = key.n.toString();
    window.__rsa2048 = key;
  } catch (e) {
    console.warn("RSA-2048 generation unavailable", e);
  }
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let w, hgt, cols, rows, cell;
  const lit = new Map();
  function resize() {
    w = canvas.clientWidth;
    hgt = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = hgt * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = w < 600 ? 16 : 22;
    cols = Math.ceil(w / cell);
    rows = Math.ceil(hgt / cell) + 1;
  }
  resize();
  addEventListener("resize", resize);
  let offset = 0;
  function frame() {
    ctx.clearRect(0, 0, w, hgt);
    ctx.font = `${cell * 0.62}px ui-monospace, Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const shift = offset % cell;
    const startRow = Math.floor(offset / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = ((startRow + r) * cols + c) % digits.length;
        const glow = lit.get(idx) || 0;
        ctx.fillStyle = glow > 0 ? `rgba(79,140,255,${0.45 + glow * 0.55})` : "rgba(236,238,241,0.30)";
        ctx.fillText(digits[idx], c * cell + cell / 2, r * cell - shift + cell / 2);
      }
    }
    for (const [k, v] of lit) v < 0.02 ? lit.delete(k) : lit.set(k, v * 0.96);
    if (Math.random() < 0.3) lit.set(Math.floor(Math.random() * digits.length), 1);
    offset += 0.25;
    if (!reduceMotion) requestAnimationFrame(frame);
  }
  frame();
}

/* ---------------- Chapter 1: rumor vs record ---------------- */
function chapterRumor() {
  const v = $("#verdicts");
  VERDICT.forEach((x) =>
    v.append(h("div", { class: `verdict ${x.tone}` }, h("div", { class: "claim" }, x.claim), h("div", { class: "answer" }, x.verdict))),
  );
  revealer.observe(v);

  const tl = $("#rumorTimeline");
  RUMOR_TIMELINE.forEach((e) =>
    tl.append(
      h(
        "li",
        {},
        h("div", { class: "date" }, e.date),
        h(
          "div",
          {},
          h("div", { class: "t", html: `<span class="tag ${e.status}">${e.status}</span>${esc(e.title)}` }),
          h("div", { class: "b" }, e.body),
        ),
      ),
    ),
  );
  revealer.observe(tl);

  // Records chart: bits by year, with RSA-2048 line far above.
  const svg = $("#recordChart");
  const W = 560, H = 360, L = 52, R = 20, T = 20, B = 36;
  const x = (yr) => L + ((yr - 1992) / (2028 - 1992)) * (W - L - R);
  const y = (bits) => T + (1 - bits / 2200) * (H - T - B);
  for (const b of [0, 512, 1024, 1536, 2048]) {
    svg.append(s("line", { x1: L, x2: W - R, y1: y(b), y2: y(b), class: "grid" }));
    svg.append(s("text", { x: L - 8, y: y(b) + 4, "text-anchor": "end" }, b));
  }
  for (const yr of [1995, 2005, 2015, 2025]) svg.append(s("text", { x: x(yr), y: H - 12, "text-anchor": "middle" }, yr));
  svg.append(s("line", { x1: L, x2: W - R, y1: y(2048), y2: y(2048), stroke: "#e5484d", "stroke-width": 2, "stroke-dasharray": "6 5" }));
  svg.append(s("text", { x: W - R, y: y(2048) - 8, "text-anchor": "end", fill: "#ff8a8d", style: "fill:#ff8a8d" }, "RSA-2048: what protects the web"));
  const pts = RECORDS.map((r) => `${x(r.year)},${y(r.bits)}`).join(" ");
  const line = s("polyline", { points: pts, fill: "none", stroke: "#4f8cff", "stroke-width": 2.5 });
  svg.append(line);
  const len = 900;
  line.style.strokeDasharray = len;
  line.style.strokeDashoffset = reduceMotion ? 0 : len;
  RECORDS.forEach((r, i) => {
    const c = s("circle", { cx: x(r.year), cy: y(r.bits), r: r.ai ? 6 : 4, fill: r.ai ? "#d79b32" : "#4f8cff" });
    svg.append(c);
    if (i === 0 || i === RECORDS.length - 1 || r.name === "RSA-768")
      svg.append(s("text", { x: x(r.year) - 6, y: y(r.bits) - 12, "text-anchor": i === RECORDS.length - 1 ? "end" : "start" }, `${r.name}, ${r.bits} bits`));
  });
  svg.append(s("circle", { cx: L + 8, cy: T + 44, r: 6, fill: "#d79b32" }));
  svg.append(s("text", { x: L + 20, y: T + 48 }, "2026, AI-assisted (classical math)"));
  // gap arrow
  const last = RECORDS[RECORDS.length - 1];
  svg.append(s("line", { x1: x(last.year), x2: x(last.year), y1: y(last.bits) - 22, y2: y(2048) + 6, stroke: "rgba(236,238,241,0.35)", "stroke-dasharray": "2 4" }));
  svg.append(s("text", { x: x(last.year) - 8, y: (y(last.bits) + y(2048)) / 2, "text-anchor": "end" }, "the gap: 1,152 bits"));
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    line.style.transition = "stroke-dashoffset 1.8s ease-out";
    line.style.strokeDashoffset = 0;
    o.disconnect();
  }, { threshold: 0.3 }).observe(svg);
}

/* ---------------- Chapter 2: RSA attack lab ---------------- */
function chapterRSA() {
  let key = null;
  let blocks = null;
  let worker = null;
  const results = []; // {bits, ms}

  function renderKey() {
    $("#rsaKey").innerHTML = `
      <dt>p</dt><dd class="secret">${key.p}</dd>
      <dt>q</dt><dd class="secret">${key.q}</dd>
      <dt>n = p × q</dt><dd>${key.n}</dd>
      <dt>e</dt><dd>${key.e}</dd>
      <dt>d (private)</dt><dd class="secret">${key.d}</dd>
      <dt>public</dt><dd>n and e. Everyone can see these.</dd>`;
  }

  $("#rsaGen").onclick = () => {
    key = generateKeyPair(Number($("#rsaBits").value));
    blocks = null;
    renderKey();
    $("#rsaEnc").disabled = false;
    $("#rsaAttack").disabled = true;
    $("#rsaCipher").textContent = "Ciphertext appears here.";
    $("#rsaAttackOut").textContent = "Waiting.";
    $("#rsaMeterBar").style.width = "0";
    document.querySelector(".attack").classList.remove("won");
  };

  $("#rsaEnc").onclick = () => {
    blocks = encryptText($("#rsaMsg").value || "hello", key.n, key.e);
    $("#rsaCipher").textContent =
      `c = m^e mod n, in ${blocks.length} block${blocks.length > 1 ? "s" : ""}:\n` + blocks.map((b) => b.c.toString(16)).join(" ");
    $("#rsaAttack").disabled = false;
  };

  $("#rsaAttack").onclick = () => {
    if (worker) worker.terminate();
    const n = key.n;
    const bits = key.bits;
    const expected = Math.pow(2, bits / 4); // rough rho iteration count
    $("#rsaAttack").disabled = true;
    $("#rsaAttackOut").textContent = `Attacking n = ${n}\nStarting Pollard's rho...`;
    worker = new Worker(new URL("./workers/factor.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        $("#rsaMeterBar").style.width = `${Math.min(95, (data.iterations / expected) * 60)}%`;
        $("#rsaAttackOut").textContent = `Attacking n = ${n}\n${data.iterations.toLocaleString()} steps, ${fmtMs(data.ms)}`;
        return;
      }
      $("#rsaAttack").disabled = false;
      if (data.type === "fail") {
        $("#rsaAttackOut").textContent = "No factor found this run. Try again.";
        return;
      }
      $("#rsaMeterBar").style.width = "100%";
      const p = BigInt(data.p), q = BigInt(data.q);
      const d = modInverse(key.e, (p - 1n) * (q - 1n));
      const stolen = decryptBlocks(blocks, n, d);
      $("#rsaAttackOut").textContent =
        `Found p = ${p}\n      q = ${q}\nin ${fmtMs(data.ms)} (${data.iterations.toLocaleString()} steps)\n` +
        `Rebuilt private key d = ${d}\nDecrypted: "${stolen}"`;
      document.querySelector(".attack").classList.add("won");
      results.push({ bits, ms: Math.max(data.ms, 0.05) });
      drawAttackChart();
    };
    worker.onerror = (e) => {
      $("#rsaAttack").disabled = false;
      $("#rsaAttackOut").textContent = `Attack worker failed: ${e.message || "unknown error"}`;
    };
    worker.postMessage({ n: n.toString() });
  };

  function drawAttackChart() {
    const svg = $("#attackChart");
    svg.innerHTML = "";
    const W = 560, H = 300, L = 60, R = 20, T = 20, B = 36;
    const x = (b) => L + ((b - 24) / (120 - 24)) * (W - L - R);
    const maxLog = Math.max(3, ...results.map((r) => Math.log10(r.ms)));
    const minLog = -1;
    const y = (ms) => T + (1 - (Math.log10(ms) - minLog) / (maxLog + 0.5 - minLog)) * (H - T - B);
    for (let e = minLog; e <= Math.ceil(maxLog); e++) {
      const ms = 10 ** e;
      svg.append(s("line", { x1: L, x2: W - R, y1: y(ms), y2: y(ms), class: "grid" }));
      svg.append(s("text", { x: L - 8, y: y(ms) + 4, "text-anchor": "end" }, fmtMs(ms)));
    }
    for (const b of [32, 48, 64, 80, 96, 112]) svg.append(s("text", { x: x(b), y: H - 12, "text-anchor": "middle" }, `${b} bits`));
    if (!results.length) {
      svg.append(s("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "Generate a key, encrypt, attack. Then try a bigger key."));
      return;
    }
    results.forEach((r) => svg.append(s("circle", { cx: x(r.bits), cy: y(r.ms), r: 5, fill: "#e5484d", opacity: 0.85 })));
  }
  drawAttackChart();

  const scale = () => {
    const bits = Number($("#scaleBits").value);
    $("#scaleBitsLabel").textContent = `${bits} bits`;
    const years = estimateCoreYears(bits);
    const sci = (v) => {
      if (v < 1e6) return Math.round(v).toLocaleString();
      const e = Math.floor(Math.log10(v));
      return `${(v / 10 ** e).toFixed(1)} × 10<sup>${e}</sup>`;
    };
    const ages = years / 1.4e10;
    const words = ages >= 1 ? `That is ${sci(ages)} times the age of the universe, on one CPU core.` : "On one CPU core.";
    $("#scaleOut").innerHTML = `about ${sci(years)} core-years<div class="bigsub small">${words}</div>`;
  };
  $("#scaleBits").oninput = scale;
  scale();
}

/* ---------------- Chapter 3: Shor ---------------- */
function chapterShor() {
  const sel = $("#shorN");
  SHOR_CASES.forEach((n) => sel.append(h("option", { value: n }, String(n))));
  sel.value = "21";
  $("#shorA").value = 2;
  const run = () => {
    const N = Number(sel.value);
    let a = Math.max(2, Math.min(N - 2, Number($("#shorA").value) || 2));
    $("#shorA").value = a;
    const res = shorSteps(N, a);
    // chart
    const svg = $("#shorChart");
    svg.innerHTML = "";
    const seq = res.sequence.length ? res.sequence : [1];
    const show = Math.min(seq.length * 3 - 2, 48);
    const vals = Array.from({ length: show }, (_, i) => seq[i % Math.max(1, seq.length - 1)]);
    const W = 560, H = 280, L = 36, R = 12, T = 16, B = 30;
    const bw = (W - L - R) / show;
    vals.forEach((v, i) => {
      const bh = (v / N) * (H - T - B);
      const period = res.r ? Math.floor(i / res.r) : 0;
      const rect = s("rect", {
        x: L + i * bw + 1, y: H - B - bh, width: Math.max(1, bw - 2), height: bh, rx: 2,
        fill: period % 2 ? "#4f8cff" : "rgba(79,140,255,0.45)",
      });
      if (!reduceMotion) rect.style.animation = `none`;
      svg.append(rect);
    });
    if (res.r) {
      for (let k = 0; k * res.r < show; k++) {
        const xx = L + k * res.r * bw;
        svg.append(s("line", { x1: xx, x2: xx, y1: T, y2: H - B, stroke: "#d79b32", "stroke-dasharray": "3 4" }));
      }
      svg.append(s("text", { x: L + 4, y: T + 10, style: "fill:#f0bd62" }, `period r = ${res.r}`));
    }
    svg.append(s("text", { x: L, y: H - 8 }, "x = 0"));
    svg.append(s("text", { x: W - R, y: H - 8, "text-anchor": "end" }, `x = ${show - 1}`));

    const list = $("#shorSteps");
    list.innerHTML = "";
    const add = (k, v, cls = "v") => list.append(h("li", {}, h("div", { class: "k" }, k), h("div", { class: cls }, v)));
    add("Step 1, classical", `Pick a random a = ${a} and check it shares no factor with N = ${N}.`);
    res.steps.forEach((st) => {
      const label = { period: "Step 2, the quantum part", half: "Step 3, classical", gcd: "Step 4, classical", fail: "Result", lucky: "Result" }[st.kind];
      add(label, st.text);
    });
    if (res.factors) add("Answer", `${N} = ${res.factors[0]} × ${res.factors[1]}`, "win");
    revealer.observe(list);
  };
  $("#shorRun").onclick = run;
  sel.onchange = run;
  run();
}

/* ---------------- Chapter 4: Harvest now, decrypt later ---------------- */
function chapterHarvest() {
  let stored = 0;
  const lane = $("#packets");
  const scene = $("#harvestScene");
  let timer = null;
  const send = () => {
    const p = h("div", { class: "packet" });
    lane.append(p);
    setTimeout(() => {
      const c = h("div", { class: "copy" });
      c.style.left = `${30 + Math.random() * 40}%`;
      c.style.top = "4px";
      lane.append(c);
      stored++;
      $("#storeCount").textContent = `${stored} packets stored, waiting for a quantum computer`;
      setTimeout(() => c.remove(), 1000);
    }, 900);
    setTimeout(() => p.remove(), 2500);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer && !reduceMotion) timer = setInterval(send, 900);
    if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
  }).observe(scene);
  if (reduceMotion) { stored = 12; $("#storeCount").textContent = "12 packets stored"; }

  const pre = $("#moscaPresets");
  MOSCA_PRESETS.forEach((p) => {
    const b = h("button", {}, p.name);
    b.onclick = () => { $("#mx").value = p.x; $("#my").value = p.y; update(); };
    pre.append(b);
  });
  const update = () => {
    const x = +$("#mx").value, y = +$("#my").value, z = +$("#mz").value;
    $("#xOut").textContent = `${x} yrs`;
    $("#yOut").textContent = `${y} yrs`;
    $("#zOut").textContent = `${z} yrs`;
    const svg = $("#moscaChart");
    svg.innerHTML = "";
    const max = Math.max(x + y, z, 10) * 1.1;
    const W = 560, L = 120, R = 20;
    const sx = (v) => ((W - L - R) * v) / max;
    svg.append(s("text", { x: 0, y: 52 }, "Secret + migrate"));
    svg.append(s("rect", { x: L, y: 36, width: sx(x), height: 26, rx: 4, fill: "#4f8cff" }));
    svg.append(s("rect", { x: L + sx(x), y: 36, width: sx(y), height: 26, rx: 4, fill: "rgba(79,140,255,0.45)" }));
    svg.append(s("text", { x: L + sx(x + y) + 8, y: 54 }, `${x + y} yrs`));
    svg.append(s("text", { x: 0, y: 132 }, "Quantum arrives"));
    svg.append(s("rect", { x: L, y: 116, width: sx(z), height: 26, rx: 4, fill: "rgba(236,238,241,0.35)" }));
    svg.append(s("text", { x: L + sx(z) + 8, y: 134 }, `${z} yrs`));
    svg.append(s("line", { x1: L + sx(z), x2: L + sx(z), y1: 20, y2: 160, stroke: "#e5484d", "stroke-dasharray": "4 4" }));
    svg.append(s("text", { x: L, y: 196 }, "Data still secret after this line can be read by whoever recorded it."));
    const v = $("#moscaVerdict");
    if (x + y > z) {
      v.className = "verdict-box bad";
      v.textContent = `At risk: ${x + y - z} years of this data's secret life fall after a quantum computer arrives. Migrate key exchange now.`;
    } else {
      v.className = "verdict-box good";
      v.textContent = `Safe for now, with ${z - x - y} years of margin. Margins shrink if estimates move.`;
    }
  };
  ["#mx", "#my", "#mz"].forEach((id) => ($(id).oninput = update));
  update();
}

/* ---------------- Chapter 5: ML-KEM handshake and signatures ---------------- */
function chapterKEM() {
  let mode = "mlkem";
  const tabs = [...document.querySelectorAll("#kemTabs button")];
  tabs.forEach((t) => {
    t.setAttribute("aria-selected", String(t.dataset.mode === mode));
    t.onclick = () => {
      mode = t.dataset.mode;
      tabs.forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      run();
    };
  });

  const step = (id, label, value, meta = "") => {
    const n = $(id);
    n.classList.remove("in");
    n.innerHTML = `<div class="lbl">${label}</div><div class="val">${value}</div>${meta ? `<div class="meta">${meta}</div>` : ""}`;
  };
  const show = (ids) => ids.forEach((id, i) => setTimeout(() => $(id).classList.add("in"), reduceMotion ? 0 : 250 + i * 420));

  async function run() {
    const r = handshake(mode);
    const sealed = await sealMessage(r.aliceSecret, $("#kemMsg").value || "hello");
    const isKem = mode !== "x25519";
    step("#hsA1", `1. Make a key pair, send the public key (${r.publicKey.length} bytes)`, hex(r.publicKey, 48), `took ${fmtMs(r.times.keygen)}`);
    step("#hsWire", `${isKem ? "2" : "2"}. ${r.wireLabel} sent back (${r.wire.length} bytes)`, hex(r.wire, 48),
      r.quantumSafe ? `<span class="ok">A recorder sees this, and a quantum computer cannot open it.</span>`
        : `<span class="nok">A recorder sees this, and Shor's algorithm could recover the secret later.</span>`);
    step("#hsB1", isKem ? "2. Encapsulate: make a fresh secret and lock it to Alice's key" : "2. Make own key pair, combine with Alice's key",
      hex(r.bobSecret), `shared secret, took ${fmtMs(r.times.encap)}`);
    step("#hsA2", isKem ? "3. Decapsulate with the private key" : "3. Combine own private key with Bob's key", hex(r.aliceSecret), `shared secret, took ${fmtMs(r.times.decap)}`);
    step("#hsSeal", "4. Message encrypted with AES-256-GCM using that secret", hex(sealed.ct, 40), `${sealed.ct.length} bytes on the wire`);
    show(["#hsA1", "#hsB1", "#hsWire", "#hsA2", "#hsSeal"]);

    const same = equalBytes(r.aliceSecret, r.bobSecret);
    const strip = $("#kemResult");
    strip.innerHTML = "";
    const cell = (k, v, cls = "") => strip.append(h("div", { class: "cell" }, h("div", { class: "k" }, k), h("div", { class: `v ${cls}` }, v)));
    cell("Secrets match", same ? "Yes, 32 identical bytes" : "No", same ? "ok" : "nok");
    cell("Bob reads", `"${sealed.pt}"`);
    cell("Total handshake time", fmtMs(r.times.keygen + r.times.encap + r.times.decap));
    cell("Safe against a future quantum computer", r.quantumSafe ? (mode === "hybrid" ? "Yes, and still safe if ML-KEM had a flaw" : "Yes") : "No", r.quantumSafe ? "ok" : "nok");
  }
  $("#kemRun").onclick = run;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { run(); o.disconnect(); } }).observe($("#kemRun"));

  // Size bars
  const bars = $("#sizeBars");
  const max = Math.max(...SIZES.map((x) => x.bytes));
  SIZES.forEach((x) => {
    const fill = h("div", { class: `fill ${x.kind}` });
    bars.append(h("div", { class: "bar-row" }, h("div", {}, x.name), h("div", { class: "track" }, fill), h("div", { class: "b" }, `${x.bytes} B`)));
    fill.dataset.w = `${(x.bytes / max) * 100}%`;
  });
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    bars.querySelectorAll(".fill").forEach((f, i) => setTimeout(() => (f.style.width = f.dataset.w), reduceMotion ? 0 : i * 90));
    o.disconnect();
  }, { threshold: 0.3 }).observe(bars);

  // Signatures
  let sig = null;
  const check = () => {
    if (!sig) return;
    const text = $("#sigCheck").value;
    const ok = sig.verify(text);
    const out = $("#sigOut");
    out.className = `verdict-box ${ok ? "good" : "bad"}`;
    out.innerHTML = ok
      ? `Signature valid. Signed by the holder of this ML-DSA key.<div class="note">Signature ${sig.signature.length} bytes (Ed25519 would be ${sig.edSignature.length}). Public key ${sig.publicKey.length} bytes. Signing took ${fmtMs(sig.times.sign)}.</div>`
      : `Signature invalid. The message was changed after signing, so the receiver rejects it.`;
  };
  $("#sigRun").onclick = () => {
    const msg = $("#sigMsg").value || "hello";
    sig = signatureDemo(msg);
    $("#sigCheck").disabled = false;
    $("#sigCheck").value = msg;
    check();
  };
  $("#sigCheck").oninput = check;
}

/* ---------------- Chapter 6: learning with errors ---------------- */
function chapterLWE() {
  let key = null;
  let revealed = false;
  const noise = () => Number($("#lweNoise").value);

  function renderEqs() {
    const lines = key.A.map((row, i) => {
      const lhs = row.map((a, j) => `${String(a).padStart(2, " ")}·s${j + 1}`).join(" + ");
      const e = key.e[i];
      const err = revealed ? ` <span class="err">(noise ${e >= 0 ? "+" : ""}${e})</span>` : "";
      return `${lhs} ≈ <span class="hl">${String(key.b[i]).padStart(2, " ")}</span>${err}`;
    });
    const secret = revealed ? `\n<span class="hl">secret s = (${key.s.join(", ")})</span>` : "\nsecret s = ( ?, ?, ?, ? )";
    $("#lweEqs").innerHTML = lines.join("\n").replace(/\n/g, "<br>") + secret.replace(/\n/g, "<br>");
  }
  function newKey() {
    key = lweKeygen({ noise: noise() });
    revealed = false;
    renderEqs();
    drawDial(null);
    $("#lweOut").textContent = "Pick a bit.";
  }
  function drawDial(d) {
    const svg = $("#lweDial");
    svg.innerHTML = "";
    const cx = 110, cy = 110, r = 84, q = 97;
    const pt = (v, rr = r) => {
      const a = (v / q) * 2 * Math.PI - Math.PI / 2;
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    };
    const arc = (from, to, color) => {
      const [x1, y1] = pt(from), [x2, y2] = pt(to);
      const large = (to - from + q) % q > q / 2 ? 1 : 0;
      svg.append(s("path", { d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`, stroke: color, "stroke-width": 16, fill: "none" }));
    };
    arc(q - 24, 24, "rgba(236,238,241,0.25)");
    arc(24, 73, "rgba(79,140,255,0.55)");
    arc(73, q - 24, "rgba(236,238,241,0.25)");
    svg.append(s("text", { x: cx, y: 14, "text-anchor": "middle" }, "0"));
    svg.append(s("text", { x: cx, y: 216, "text-anchor": "middle" }, "48"));
    svg.append(s("text", { x: cx, y: cy - 4, "text-anchor": "middle" }, "near 0 = bit 0"));
    svg.append(s("text", { x: cx, y: cy + 14, "text-anchor": "middle", style: "fill:#8fb4ff" }, "near 48 = bit 1"));
    if (d !== null) {
      const [x, y] = pt(d, r);
      svg.append(s("circle", { cx: x, cy: y, r: 9, fill: "#d79b32", stroke: "#0b0c0e", "stroke-width": 3 }));
    }
  }
  function enc(bit) {
    const ct = lweEncrypt(key, bit);
    const out = lweDecrypt(key, ct);
    drawDial(out.d);
    const picked = ct.subset.map((p, i) => (p ? i + 1 : null)).filter(Boolean).join(", ");
    $("#lweOut").innerHTML =
      `Add up equations ${picked}, then add ${bit ? "48 (half of 97)" : "nothing"}.\n` +
      `Ciphertext: u = (${ct.u.join(", ")}), v = ${ct.v}\n` +
      `Decrypt: v − u·s = ${out.d}, so the bit is ${out.bit}. ` +
      (out.bit === bit ? `<span class="ok">Correct.</span>` : `<span class="nok">Wrong: the noise grew too big.</span>`);
  }
  const rate = () => {
    $("#noiseOut").textContent = noise();
    const r = lweErrorRate({ noise: noise() });
    $("#lweRate").textContent = `Out of 400 test encryptions at this noise level, ${(r * 100).toFixed(1)}% decrypt wrongly. Too little noise is easy to solve; too much breaks decryption. ML-KEM picks the middle.`;
  };
  $("#lweNew").onclick = newKey;
  $("#lweReveal").onclick = () => { revealed = !revealed; renderEqs(); $("#lweReveal").textContent = revealed ? "Hide secret and noise" : "Reveal secret and noise"; };
  $("#lweEnc0").onclick = () => enc(0);
  $("#lweEnc1").onclick = () => enc(1);
  $("#lweNoise").oninput = () => { rate(); newKey(); };
  newKey();
  rate();
}

/* ---------------- Chapter 7: deadlines ---------------- */
function chapterDeadlines() {
  const t = $("#deadlineTrack");
  DEADLINES.forEach((d, i) =>
    t.append(h("li", { class: i >= 4 ? "future" : "" }, h("div", { class: "y" }, d.year), h("div", { class: "w" }, d.who), h("div", { class: "x" }, d.text))),
  );
  revealer.observe(t);
}

/* ---------------- Chapter 8: ask ---------------- */
// Minimal, escape-first markdown: bold, inline code, bullet lines.
function renderMd(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^#{1,4} (.*)$/gm, "<strong>$1</strong>")
    .replace(/^[-*] /gm, "• ");
}

function chapterAsk() {
  const pre = $("#askPresets");
  ASK_PRESETS.forEach((q) => {
    const b = h("button", {}, q);
    b.onclick = () => { $("#askQ").value = q; ask(); };
    pre.append(b);
  });
  let busy = false;
  async function ask() {
    const q = $("#askQ").value.trim();
    if (!q || busy) return;
    busy = true;
    $("#askGo").disabled = true;
    const out = $("#askOut");
    out.className = "answer dim";
    out.textContent = "Thinking...";
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, level: $("#askLevel").value }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        out.className = res.ok ? "answer" : "answer dim";
        out.innerHTML = renderMd(text);
      }
      if (!text) out.textContent = "No answer came back.";
    } catch (e) {
      out.textContent = "Could not reach the explainer server. Is npm run dev running?";
    } finally {
      busy = false;
      $("#askGo").disabled = false;
    }
  }
  $("#askGo").onclick = ask;
  $("#askQ").addEventListener("keydown", (e) => e.key === "Enter" && ask());
}

/* ---------------- FAQ, sources, nav ---------------- */
function extras() {
  const list = $("#faqList");
  FAQ.forEach((f) => list.append(h("details", {}, h("summary", {}, f.q), h("p", {}, f.a))));
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  document.head.append(h("script", { type: "application/ld+json" }, JSON.stringify(ld)));

  const src = $("#sourceLinks");
  SOURCES.forEach(([name, url]) => src.append(h("a", { href: url, target: "_blank", rel: "noopener" }, name)));

  const links = [...document.querySelectorAll(".chapters a")];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section.chapter[id]").forEach((sec) => io.observe(sec));
}

hero();
chapterRumor();
chapterRSA();
chapterShor();
chapterHarvest();
chapterKEM();
chapterLWE();
chapterDeadlines();
chapterAsk();
extras();
