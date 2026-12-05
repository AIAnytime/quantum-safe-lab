// Facts shown in the app. Status: "rumor" | "reported" | "published" | "official" | "deadline".
// Checked against public reporting as of 4 December 2026. Verify before you publish.

export const RUMOR_TIMELINE = [
  {
    date: "Sep 2026",
    status: "reported",
    title: "RSA-260 and RSA-896 factored with AI coding help",
    body: "Engineers used AI coding agents to speed up the classical number field sieve. About 862 and 896 bits. No new math, and far from 2048.",
  },
  {
    date: "24 to 26 Nov 2026",
    status: "rumor",
    title: "Talk of a polynomial-time attack from an AI lab",
    body: "A well-known complexity researcher blogged that he had heard labs had a breakthrough; Nature ran an explainer calling it unconfirmed.",
  },
  {
    date: "29 Nov 2026",
    status: "rumor",
    title: "\"I've heard this from a few people\"",
    body: "Elon Musk replied to a post claiming a frontier AI lab cracked RSA-2048. Millions of views. No paper, code or factored key followed.",
  },
  {
    date: "29 Nov 2026",
    status: "reported",
    title: "21 cryptographers form a review group (CIRG)",
    body: "Formed to assess the claims quickly and publish a joint view.",
  },
  {
    date: "30 Nov 2026",
    status: "published",
    title: "Anthropic publishes four lattice papers",
    body: "A quasi-polynomial quantum algorithm for certain structured lattices, the math under ML-KEM and ML-DSA. Not about RSA. CIRG called the cost against standard parameters \"galactic\".",
  },
  {
    date: "2 Dec 2026",
    status: "official",
    title: "NSA advisory and a joint US statement",
    body: "NSA tells National Security System owners to accelerate post-quantum migration. A joint NSA, ONCD and CISA statement says AI companies disclosed findings affecting some cryptography, without naming RSA.",
  },
  {
    date: "2 Dec 2026",
    status: "reported",
    title: "UK NCSC: no practical threat to standardized PQC",
    body: "The UK's cyber agency says recent research does not break the standardized post-quantum algorithms.",
  },
];

export const VERDICT = [
  { claim: "AI factored an RSA-2048 key", verdict: "No evidence", tone: "no" },
  { claim: "AI helped set new factoring records", verdict: "Yes, around 900 bits", tone: "partly" },
  { claim: "AI found new attack math on lattices", verdict: "Yes, theoretical, not practical", tone: "partly" },
  { claim: "Governments say migrate faster", verdict: "Yes", tone: "yes" },
];

// Public factoring records (bits of n), for the gap chart.
export const RECORDS = [
  { name: "RSA-129", year: 1994, bits: 426 },
  { name: "RSA-155", year: 1999, bits: 512 },
  { name: "RSA-200", year: 2005, bits: 663 },
  { name: "RSA-768", year: 2009, bits: 768 },
  { name: "RSA-240", year: 2019, bits: 795 },
  { name: "RSA-250", year: 2020, bits: 829 },
  { name: "RSA-260", year: 2026, bits: 862, ai: true },
  { name: "RSA-896", year: 2026, bits: 896, ai: true },
];

export const DEADLINES = [
  { year: "Aug 2024", who: "NIST", text: "FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA) published as final standards." },
  { year: "Mar 2025", who: "NIST", text: "HQC selected as a backup key exchange built on different math (error-correcting codes)." },
  { year: "Jun 2026", who: "White House", text: "Executive order to accelerate federal post-quantum migration; OMB memo M-26-15 sets execution steps." },
  { year: "2 Dec 2026", who: "NSA", text: "Advisory: inventory public-key crypto, modernize PKI, move TLS to 1.3 with approved profiles." },
  { year: "1 Jan 2027", who: "NSA CNSA 2.0", text: "New National Security System acquisitions must support CNSA 2.0 algorithms (ML-KEM-1024, ML-DSA-87)." },
  { year: "2030", who: "NIST IR 8547 (draft)", text: "RSA-2048 and P-256 class algorithms deprecated. EU targets high-priority systems by end of 2030." },
  { year: "2031", who: "NSA CNSA 2.0", text: "CNSA 2.0 in use across National Security Systems. US and UK target early 2031 for priority systems." },
  { year: "2035", who: "NIST and NSM-10", text: "Quantum-vulnerable public-key algorithms disallowed. Full US federal migration target. Japan's government target is also around 2035." },
];

export const MOSCA_PRESETS = [
  { name: "Group chat", x: 1, y: 2 },
  { name: "Bank records", x: 10, y: 6 },
  { name: "Medical records", x: 25, y: 8 },
  { name: "Government secrets", x: 50, y: 10 },
];

export const SHOR_CASES = [15, 21, 33, 35, 39, 51, 55, 77, 91, 143, 221, 323];

export const ASK_PRESETS = [
  "Did AI break RSA-2048?",
  "What does harvest now, decrypt later mean for my WhatsApp chats?",
  "Why is ML-KEM safe against quantum computers?",
  "What should a developer change in their app this year?",
];

export const FAQ = [
  {
    q: "Has RSA-2048 been broken?",
    a: "No. As of December 2026 there is no public evidence that anyone, with AI or a quantum computer, has factored an RSA-2048 key. The largest public factoring records are about 900 bits, set with the classical number field sieve.",
  },
  {
    q: "What is post-quantum cryptography?",
    a: "Post-quantum cryptography is encryption and signing built on math problems that quantum computers are not known to solve quickly. NIST standardized ML-KEM for key exchange and ML-DSA and SLH-DSA for signatures in August 2024. They run on ordinary computers and phones.",
  },
  {
    q: "Why does a quantum computer threaten RSA?",
    a: "Shor's algorithm lets a large error-corrected quantum computer find the period of a^x mod N, and that period reveals the prime factors of N. Once you know the factors, you can compute the RSA private key. Public estimates put RSA-2048 at around a million noisy physical qubits, far beyond today's machines.",
  },
  {
    q: "What is harvest now, decrypt later?",
    a: "Harvest now, decrypt later means an attacker records encrypted traffic today and decrypts it once a capable quantum computer exists. Data that must stay secret for many years is at risk even before that machine is built. This is why key exchange is migrating first.",
  },
  {
    q: "Do I need to change anything today?",
    a: "Most people only need to keep their browsers, phones and apps updated, since Chrome, Firefox, Cloudflare, Apple and Signal already use hybrid post-quantum key exchange. Developers and companies should inventory where they use RSA and elliptic curves, move to TLS 1.3, and plan for ML-KEM and ML-DSA.",
  },
  {
    q: "Is this lab safe to use for my own data?",
    a: "No. Quantum-Safe Lab is for teaching. The RSA keys are deliberately tiny so they can be broken live, and keys are generated fresh in your browser and thrown away.",
  },
];

export const SOURCES = [
  ["NIST FIPS 203, 204, 205", "https://csrc.nist.gov/projects/post-quantum-cryptography"],
  ["NIST IR 8547 (draft transition)", "https://csrc.nist.gov/pubs/ir/8547/ipd"],
  ["NSA CNSA 2.0 and PQC hub", "https://www.nsa.gov/Cybersecurity/Post-Quantum-Cryptography-Resource-Hub/"],
  ["CISA post-quantum initiative", "https://www.cisa.gov/quantum"],
  ["MIT Technology Review on the lattice papers", "https://www.technologyreview.com/2026/12/01/1150237/anthropics-bombshell-cryptography-breakthrough-is-kind-of-fine-actually/"],
  ["SOCRadar: RSA-2048 rumor evidence", "https://socradar.io/blog/rsa-2048-break-rumor-ai-cryptanalysis/"],
  ["CyberScoop: NSA advisory", "https://cyberscoop.com/nsa-post-quantum-cryptography-advisory/"],
  ["Gidney 2025: RSA-2048 with under 1M qubits", "https://arxiv.org/abs/2505.15917"],
];
