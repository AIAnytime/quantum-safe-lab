// Factors n = p * q with Pollard's rho (Brent variant). Runs off the main
// thread and reports progress so the UI can show the attack live.

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

function randomBelow(n) {
  const r = BigInt(Math.floor(Math.random() * Number.MAX_SAFE_INTEGER));
  return (r % (n - 3n)) + 2n;
}

function brent(n, report) {
  if (n % 2n === 0n) return 2n;
  let iterations = 0;
  for (let attempt = 0; attempt < 50; attempt++) {
    let y = randomBelow(n);
    const c = randomBelow(n);
    const m = 128;
    let g = 1n, r = 1, q = 1n, x = 0n, ys = 0n;
    while (g === 1n) {
      x = y;
      for (let i = 0; i < r; i++) y = (y * y + c) % n;
      let k = 0;
      while (k < r && g === 1n) {
        ys = y;
        const lim = Math.min(m, r - k);
        for (let i = 0; i < lim; i++) {
          y = (y * y + c) % n;
          q = (q * (x > y ? x - y : y - x)) % n;
        }
        iterations += lim;
        g = gcd(q, n);
        k += m;
        if ((iterations & 0x3fff) < m) report(iterations);
      }
      r *= 2;
    }
    if (g === n) {
      do {
        ys = (ys * ys + c) % n;
        g = gcd(x > ys ? x - ys : ys - x, n);
      } while (g === 1n);
    }
    if (g !== n) return { factor: g, iterations };
  }
  return { factor: null, iterations };
}

self.onmessage = (ev) => {
  const n = BigInt(ev.data.n);
  const t0 = performance.now();
  let last = 0;
  const report = (iterations) => {
    const now = performance.now();
    if (now - last > 60) {
      last = now;
      self.postMessage({ type: "progress", iterations, ms: now - t0 });
    }
  };
  const { factor, iterations } = brent(n, report);
  const ms = performance.now() - t0;
  if (!factor) return self.postMessage({ type: "fail", iterations, ms });
  self.postMessage({ type: "done", p: factor.toString(), q: (n / factor).toString(), iterations, ms });
};
