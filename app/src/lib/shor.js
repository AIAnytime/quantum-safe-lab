// The classical skeleton of Shor's algorithm. A quantum computer's only job is
// step 2 (finding the period r). Here we find r by brute force, which is exactly
// the part that becomes impossible for 2048-bit numbers on normal hardware.
import { gcd, modPow } from "./rsa.js";

export function shorSteps(N, a) {
  N = BigInt(N);
  a = BigInt(a);
  const steps = [];
  const g0 = gcd(a, N);
  if (g0 !== 1n) {
    steps.push({ kind: "lucky", text: `gcd(${a}, ${N}) = ${g0}. The guess already shares a factor.` });
    return { steps, factors: [g0, N / g0], sequence: [], r: null };
  }
  const sequence = [];
  let r = null;
  let v = 1n;
  for (let x = 0; x < 200; x++) {
    sequence.push(Number(v));
    if (x > 0 && v === 1n) {
      r = x;
      break;
    }
    v = (v * a) % N;
  }
  steps.push({ kind: "period", text: `The sequence ${a}^x mod ${N} repeats every r = ${r} steps.` });
  if (r % 2 !== 0) {
    steps.push({ kind: "fail", text: `r = ${r} is odd, so this guess does not work. Pick another a.` });
    return { steps, factors: null, sequence, r };
  }
  const half = modPow(a, BigInt(r / 2), N);
  if (half === N - 1n) {
    steps.push({ kind: "fail", text: `${a}^(r/2) mod ${N} = ${N - 1n}, which is -1. Pick another a.` });
    return { steps, factors: null, sequence, r };
  }
  const f1 = gcd(half - 1n, N);
  const f2 = gcd(half + 1n, N);
  steps.push({ kind: "half", text: `${a}^(r/2) mod ${N} = ${half}` });
  steps.push({ kind: "gcd", text: `gcd(${half} - 1, ${N}) = ${f1}   and   gcd(${half} + 1, ${N}) = ${f2}` });
  return { steps, factors: [f1, f2], sequence, r };
}
