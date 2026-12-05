// Server-side explainer endpoint: POST /api/ask { question, level }
// Streams plain text back to the browser. Reads ANTHROPIC_API_KEY from ../.env.
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import Anthropic from "@anthropic-ai/sdk";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../.env"), quiet: true });
dotenv.config({ path: path.resolve(here, "../.env"), quiet: true });

const MODEL = "claude-opus-5-5";

const SYSTEM = `You explain cryptography inside an interactive teaching app called "Quantum-Safe Lab".
The app has chapters: the RSA-2048 rumor and the facts, an RSA attack lab (factoring small keys), Shor's period finding,
harvest-now-decrypt-later and Mosca's inequality, an ML-KEM (FIPS 203) handshake with a hybrid X25519 option,
ML-DSA signatures, a toy learning-with-errors demo, and the NIST / NSA CNSA 2.0 migration deadlines.

Context as of early December 2026 (state uncertainty when it matters):
- No public evidence shows RSA-2048 has been factored by AI or by any quantum computer. The late-November 2026 rumor traced to hearsay.
- Public factoring records with AI coding help (Sept 2026) reached about 862 and 896 bits using the classical number field sieve, with no new math.
- On 30 Nov 2026 Anthropic published four papers on lattice cryptography, including a quasi-polynomial quantum algorithm for certain structured lattices. Reviewers (CIRG) called its cost "galactic" for ML-KEM and ML-DSA parameters; it is not a practical attack.
- NIST published FIPS 203 (ML-KEM), 204 (ML-DSA), 205 (SLH-DSA) in Aug 2024 and picked HQC as a backup KEM in March 2025. NIST IR 8547 (draft) deprecates 112-bit RSA/ECC after 2030 and disallows it after 2035.
- NSA CNSA 2.0: new National Security System acquisitions must be compliant from 1 Jan 2027; NSA issued an advisory on 2 Dec 2026 urging faster migration.

Rules: answer in plain English for the requested level, with one concrete example or analogy, under 180 words.
Use short paragraphs or a short list. No emojis. Do not invent dates, numbers, or quotes. If unsure, say so.`;

const LEVELS = {
  kid: "Explain it so a curious 12-year-old understands.",
  dev: "Explain it for a software developer who knows HTTPS but not cryptography math.",
  expert: "Explain it for a security engineer; be precise and technical.",
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 20_000) reject(new Error("too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

export async function askHandler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    return res.end("POST only");
  }
  let question = "";
  let level = "dev";
  try {
    const body = JSON.parse((await readBody(req)) || "{}");
    question = String(body.question || "").slice(0, 1200).trim();
    level = LEVELS[body.level] ? body.level : "dev";
  } catch {
    res.statusCode = 400;
    return res.end("Bad request");
  }
  if (!question) {
    res.statusCode = 400;
    return res.end("Ask a question first.");
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    res.statusCode = 503;
    return res.end("No ANTHROPIC_API_KEY found in .env, so the explainer is offline. Every other demo works without it.");
  }

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");

  const client = new Anthropic();
  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: `${LEVELS[level]}\n\nQuestion: ${question}` }],
    });
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        res.write(event.delta.text);
      }
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      res.write("\n\nThe model declined this one. Try rephrasing the question.");
    }
    res.end();
  } catch (err) {
    console.error("[api/ask]", err?.status || "", err?.message || err);
    if (!res.headersSent) res.statusCode = 502;
    res.end(`\n\nThe explainer could not answer (${err?.status || "network"} error). Check the API key in .env.`);
  }
}
