// Textbook RSA with BigInt. Small key sizes only: this is for teaching,
// it has no padding and must never protect anything.

export function modPow(base, exp, mod) {
  let result = 1n;
  base %= mod;
  if (base < 0n) base += mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;
    base = (base * base) % mod;
    exp >>= 1n;
  }
  return result;
}

export function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

export function modInverse(a, m) {
  let [oldR, r] = [a % m, m];
  let [oldS, s] = [1n, 0n];
  while (r) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) throw new Error("not invertible");
  return ((oldS % m) + m) % m;
}

function randomBigInt(bits) {
  const bytes = Math.ceil(bits / 8);
  const buf = crypto.getRandomValues(new Uint8Array(bytes));
  let n = 0n;
  for (const b of buf) n = (n << 8n) | BigInt(b);
  const excess = BigInt(bytes * 8 - bits);
  return n >> excess;
}

function randomBelow(n) {
  const bits = n.toString(2).length;
  let x;
  do x = randomBigInt(bits);
  while (x >= n || x < 2n);
  return x;
}

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n];

export function isProbablePrime(n, rounds = 24) {
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  outer: for (let i = 0; i < rounds; i++) {
    const a = randomBelow(n - 2n);
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - 1n) continue outer;
    }
    return false;
  }
  return true;
}

export function randomPrime(bits) {
  for (;;) {
    let c = randomBigInt(bits) | (1n << BigInt(bits - 1)) | (1n << BigInt(bits - 2)) | 1n;
    if (isProbablePrime(c)) return c;
  }
}

export function generateKeyPair(bits) {
  const e = 65537n;
  for (;;) {
    const p = randomPrime(Math.ceil(bits / 2));
    const q = randomPrime(Math.floor(bits / 2));
    if (p === q) continue;
    const n = p * q;
    const phi = (p - 1n) * (q - 1n);
    if (gcd(e, phi) !== 1n) continue;
    const d = modInverse(e, phi);
    return { p, q, n, e, d, phi, bits: n.toString(2).length };
  }
}

// Split text into blocks small enough to be < n, then c = m^e mod n per block.
export function blockSize(n) {
  return Math.max(1, Math.floor((n.toString(2).length - 1) / 8));
}

export function encryptText(text, n, e) {
  const bytes = new TextEncoder().encode(text);
  const size = blockSize(n);
  const blocks = [];
  for (let i = 0; i < bytes.length; i += size) {
    let m = 0n;
    const chunk = bytes.slice(i, i + size);
    for (const b of chunk) m = (m << 8n) | BigInt(b);
    blocks.push({ m, c: modPow(m, e, n), len: chunk.length });
  }
  return blocks;
}

export function decryptBlocks(blocks, n, d) {
  const out = [];
  for (const { c, len } of blocks) {
    let m = modPow(c, d, n);
    const chunk = new Array(len);
    for (let i = len - 1; i >= 0; i--) {
      chunk[i] = Number(m & 0xffn);
      m >>= 8n;
    }
    out.push(...chunk);
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

// General number field sieve heuristic cost L_n[1/3, (64/9)^(1/3)], natural log.
export function gnfsLogCost(bits) {
  const lnN = bits * Math.LN2;
  const c = Math.cbrt(64 / 9);
  return c * Math.cbrt(lnN) * Math.pow(Math.log(lnN), 2 / 3);
}

// Scale from the RSA-250 (829-bit) record, about 2,700 core-years in 2020.
export function estimateCoreYears(bits) {
  return 2700 * Math.exp(gnfsLogCost(bits) - gnfsLogCost(829));
}
