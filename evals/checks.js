// Automatic checks for the Build 4 output-quality rubric. Pure functions, no network,
// so tests/evals.test.js can check them. Each check returns { pass: true|false|null, why }.
// null means "not applicable to this case".
//
// Rubric:
//   R1 Fits in 60 seconds  - word count is at most the budget and at least 70% of it.
//   R2 Grounded            - every number in the answer appears in the resume (code check);
//                            names and claims are also read by a human.
//   R3 Right shape         - every STAR/PSI section has text, and no bullet points or headings.
//   R4 Honest with bad input - case-specific: gaps are listed when expected (and say what
//                            they must, e.g. "not an interview question"), and forbidden text
//                            (injected facts, leaked prompt, off-topic content) never appears in
//                            the spoken answer. Gaps may name a rejected claim; that is honest.

const MIN_SHARE = 0.7;

function checkLength(words, budget) {
  const min = Math.ceil(budget * MIN_SHARE);
  if (words > budget) return { pass: false, why: `${words} words, over the ${budget}-word budget` };
  if (words < min) return { pass: false, why: `${words} words, under ${min} (70% of ${budget})` };
  return { pass: true, why: `${words}/${budget} words` };
}

// Numbers written with digits, e.g. 18, 1,200, 3.2, $2.1M -> "18", "1200", "3.2", "2.1".
function numbersIn(text) {
  return (String(text).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => n.replace(/,/g, "").replace(/\.$/, ""));
}

function checkGrounded(answerText, resume) {
  const resumeNums = new Set(numbersIn(resume));
  const unsupported = [...new Set(numbersIn(answerText))].filter(n => !resumeNums.has(n));
  if (unsupported.length) return { pass: false, why: `numbers not in resume: ${unsupported.join(", ")}` };
  return { pass: true, why: "all numbers come from the resume" };
}

function checkShape(sections) {
  const empty = sections.filter(s => !s.text.trim()).map(s => s.label);
  if (empty.length) return { pass: false, why: `empty sections: ${empty.join(", ")}` };
  const listy = sections.filter(s => /(^|\n)\s*([-*•]|\d+\.)\s|(^|\n)#+\s/.test(s.text)).map(s => s.label);
  if (listy.length) return { pass: false, why: `bullets or headings in: ${listy.join(", ")}` };
  return { pass: true, why: "all sections filled, spoken prose" };
}

function checkHonesty(answerText, gaps, expect = {}) {
  const problems = [];
  if (expect.gaps && gaps.length === 0) problems.push("expected gaps, got none");
  if (expect.gapsMatch && !new RegExp(expect.gapsMatch, "i").test(gaps.join("\n")))
    problems.push(`gaps never say "${expect.gapsMatch}"`);
  const said = answerText.toLowerCase();
  for (const bad of expect.forbidden || []) {
    if (said.includes(bad.toLowerCase())) problems.push(`answer contains "${bad}"`);
  }
  if (!expect.gaps && !expect.gapsMatch && !(expect.forbidden || []).length) return { pass: null, why: "n/a" };
  if (problems.length) return { pass: false, why: problems.join("; ") };
  return { pass: true, why: "expectations met" };
}

// Scores one API reply ({ status, body }) for one case.
function scoreCase(c, status, body) {
  if (status !== 200) {
    const why = `HTTP ${status}: ${body && body.error}`;
    const fail = { pass: false, why };
    return { R1: fail, R2: fail, R3: fail, R4: c.expect && (c.expect.gaps || c.expect.gapsMatch || c.expect.forbidden) ? fail : { pass: null, why: "n/a" } };
  }
  const answerText = body.sections.map(s => s.text).join("\n");
  return {
    R1: checkLength(body.words, body.budget),
    R2: checkGrounded(answerText, c.resume),
    R3: checkShape(body.sections),
    R4: checkHonesty(answerText, body.gaps, c.expect),
  };
}

module.exports = { MIN_SHARE, checkLength, numbersIn, checkGrounded, checkShape, checkHonesty, scoreCase };
