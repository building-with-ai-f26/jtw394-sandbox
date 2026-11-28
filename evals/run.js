// Runs the 10 Build 4 eval cases against the LOCAL app and writes a scorecard.
//
// Usage (two terminals):
//   1) npm start                      (the local server, with your key in .env)
//   2) node evals/run.js before       (or: after)
//   Re-score saved replies without calling Claude:  node evals/run.js before --rescore
//
// Each case is one real POST /api/reform, so it costs real money (about $0.0003 per call on Haiku,
// up to 2 calls per case with the server's retry). Restart the server between runs: the per-visitor
// rate limit is 10 requests per 15 minutes, and this script sends exactly 10.
//
// Writes evals/results-<label>.json (full replies) and evals/results-<label>.md (scorecard).

const fs = require("node:fs");
const path = require("node:path");
const { scoreCase } = require("./checks");

const label = process.argv[2];
if (!/^[a-z0-9-]+$/.test(label || "")) {
  console.error("Usage: node evals/run.js <label>   e.g. before / after");
  process.exit(1);
}
// Local server only, never the live site.
const URL = `http://127.0.0.1:${Number(process.env.PORT) || 3000}/api/reform`;
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "cases.json"), "utf8"));
const RULES = ["R1", "R2", "R3", "R4"];
const mark = r => (r.pass === null ? "–" : r.pass ? "✅" : "❌");

// --rescore: re-score the saved replies in results-<label>.json with the current checks.
// No requests, no cost. Used when a check itself was wrong, so the replies stay the same.
function rescore() {
  const saved = JSON.parse(fs.readFileSync(path.join(__dirname, `results-${label}.json`), "utf8"));
  return saved.map(x => ({ ...x, scores: scoreCase(cases.find(c => c.id === x.id), x.status, x.body) }));
}

async function main() {
  const results = process.argv.includes("--rescore") ? rescore() : await runCases();
  report(results);
}

async function runCases() {
  const results = [];
  for (const c of cases) {
    process.stdout.write(`${c.id} ... `);
    const res = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: c.question, resume: c.resume, wps: c.wps, method: c.method }),
    });
    const body = await res.json();
    const scores = scoreCase(c, res.status, body);
    results.push({ id: c.id, kind: c.kind, question: c.question, method: c.method, wps: c.wps, status: res.status, body, scores });
    console.log(RULES.map(r => `${r} ${mark(scores[r])}`).join("  "));
    if (res.status === 429) { console.error("Rate limited. Restart the server and run again."); break; }
  }
  return results;
}

function report(results) {
  const passed = r => results.filter(x => x.scores[r].pass === true).length;
  const applicable = r => results.filter(x => x.scores[r].pass !== null).length;
  const cost = results.reduce((n, x) => n + (x.body.costUsd || 0), 0);

  const lines = [
    `# Eval results: ${label}`,
    "",
    `Run ${new Date().toISOString()} · model ${results.find(x => x.body.model)?.body.model || "?"} · cost $${cost.toFixed(4)}`,
    "",
    "Automatic checks only. R2 (grounded) checks numbers; names and claims need a human read (see the review notes).",
    "",
    "| Case | Kind | R1 Length | R2 Grounded | R3 Shape | R4 Honest |",
    "| --- | --- | --- | --- | --- | --- |",
    ...results.map(x => `| ${x.id} | ${x.kind} | ${RULES.map(r => `${mark(x.scores[r])} ${x.scores[r].why}`).join(" | ")} |`),
    `| **Total** | | **${passed("R1")}/${applicable("R1")}** | **${passed("R2")}/${applicable("R2")}** | **${passed("R3")}/${applicable("R3")}** | **${passed("R4")}/${applicable("R4")}** |`,
    "",
    "## Answers",
  ];
  for (const x of results) {
    lines.push("", `### ${x.id} (${x.kind}) · ${x.method} · ${x.wps} wps`, "", `**Q:** ${x.question}`, "");
    if (x.status !== 200) { lines.push(`_Error ${x.status}: ${x.body.error}_`); continue; }
    for (const s of x.body.sections) lines.push(`**${s.label}:** ${s.text}`, "");
    lines.push(`**Gaps:** ${x.body.gaps.length ? x.body.gaps.join(" / ") : "(none)"}`);
  }

  fs.writeFileSync(path.join(__dirname, `results-${label}.json`), JSON.stringify(results, null, 2));
  fs.writeFileSync(path.join(__dirname, `results-${label}.md`), lines.join("\n") + "\n");
  console.log(`\nR1 ${passed("R1")}/${applicable("R1")} · R2 ${passed("R2")}/${applicable("R2")} · R3 ${passed("R3")}/${applicable("R3")} · R4 ${passed("R4")}/${applicable("R4")} · cost $${cost.toFixed(4)}`);
  console.log(`Wrote evals/results-${label}.md`);
}

main().catch(err => {
  console.error(err.cause?.code === "ECONNREFUSED" ? "Server not running. Start it with: npm start" : err);
  process.exit(1);
});
