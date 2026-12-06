# Quantum-Safe Lab

Interactive demo for the RSA-2048 rumor, Shor's algorithm, and NIST post-quantum crypto.

- 📖 Blog: [Did AI Break RSA-2048? What Actually Happened](https://aianytime.net/blog/did-ai-break-rsa-2048)
- 🎥 Video: [Did AI Just Break RSA-2048? I Tested It Live](https://www.youtube.com/watch?v=18P0y9SKcHQ)

## Architecture

![Architecture](architecture.png)

## Run

```bash
cd app
npm install
npm run dev
# open http://localhost:5178
```

The Ask chapter needs `ANTHROPIC_API_KEY` in a `.env` file at the repo root (`ANTHROPIC_API_KEY=...`). Every other chapter works offline without a key.

## Chapters

1. **Rumor**: verdict cards, sourced timeline, factoring-record chart (896 vs 2048 bits)
2. **RSA**: make a key, encrypt, factor it live in a Web Worker, plot time vs bits, GNFS estimate for 2048
3. **Shor**: period finding for small N, step by step
4. **Harvest now, decrypt later**: packet recorder animation, Mosca's inequality calculator
5. **ML-KEM**: X25519 vs ML-KEM-768 vs hybrid handshake, byte sizes, ML-DSA tamper test
6. **Lattices**: toy learning-with-errors, noise slider shows the security/correctness trade-off
7. **Deadlines**: NIST, NSA CNSA 2.0, EO, EU, Japan
8. **Ask**: streamed explanations from Claude at three levels

## Files

- `architecture.png`: technical diagram
- `app/src/data.js`: every fact shown in the app. Update this if news changes before you record.

## Recording tips

- Record at 1440x900 or 1920x1080, browser zoom 110 to 125%.
- Measured: 80 bits ~0.25 s, 104 bits ~7 s, 112 bits up to a minute or more (varies per run). Use 112 for a dramatic pause.
- Turn on reduced motion in macOS to freeze animations if you need still shots.
