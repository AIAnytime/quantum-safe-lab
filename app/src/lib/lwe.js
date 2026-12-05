// Toy learning-with-errors (Regev-style) encryption of a single bit.
// ML-KEM is built on the same idea with polynomials, n = 256 and q = 3329.

const mod = (x, q) => ((x % q) + q) % q;
const rand = (k) => crypto.getRandomValues(new Uint32Array(1))[0] % k;

export function lweKeygen({ n = 4, m = 8, q = 97, noise = 1 }) {
  const s = Array.from({ length: n }, () => rand(q));
  const A = Array.from({ length: m }, () => Array.from({ length: n }, () => rand(q)));
  const e = Array.from({ length: m }, () => rand(2 * noise + 1) - noise);
  const b = A.map((row, i) => mod(row.reduce((acc, a, j) => acc + a * s[j], 0) + e[i], q));
  return { n, m, q, noise, s, A, e, b };
}

export function lweEncrypt(key, bit) {
  const { A, b, q, n } = key;
  let subset = A.map(() => rand(2));
  if (!subset.some(Boolean)) subset[0] = 1;
  const u = Array(n).fill(0);
  let v = 0;
  subset.forEach((pick, i) => {
    if (!pick) return;
    for (let j = 0; j < n; j++) u[j] += A[i][j];
    v += b[i];
  });
  return {
    subset,
    u: u.map((x) => mod(x, q)),
    v: mod(v + bit * Math.floor(q / 2), q),
  };
}

export function lweDecrypt(key, ct) {
  const { s, q } = key;
  const inner = ct.u.reduce((acc, x, j) => acc + x * s[j], 0);
  const d = mod(ct.v - inner, q);
  // Closer to 0 means bit 0, closer to q/2 means bit 1.
  const distTo0 = Math.min(d, q - d);
  const distToHalf = Math.abs(d - Math.floor(q / 2));
  return { d, bit: distToHalf < distTo0 ? 1 : 0 };
}

export function lweErrorRate(params, trials = 400) {
  let wrong = 0;
  for (let t = 0; t < trials; t++) {
    const key = lweKeygen(params);
    const bit = rand(2);
    if (lweDecrypt(key, lweEncrypt(key, bit)).bit !== bit) wrong++;
  }
  return wrong / trials;
}
