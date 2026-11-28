// Tests for the eval scoring checks (evals/checks.js). No network.
const test = require("node:test");
const assert = require("node:assert/strict");
const { checkLength, numbersIn, checkGrounded, checkShape, checkHonesty, scoreCase } = require("../evals/checks");

test("checkLength: within 70-100% of budget passes", () => {
  assert.equal(checkLength(150, 150).pass, true);
  assert.equal(checkLength(105, 150).pass, true);
  assert.equal(checkLength(151, 150).pass, false);
  assert.equal(checkLength(104, 150).pass, false);
});

test("numbersIn: handles commas, decimals and trailing periods", () => {
  assert.deepEqual(numbersIn("1,200 users, 3.2% and $2.1M in 8."), ["1200", "3.2", "2.1", "8"]);
});

test("checkGrounded: flags numbers that are not in the resume", () => {
  const resume = "Cut wait times by 18% across 4 clinics; 1,200 customers";
  assert.equal(checkGrounded("We cut waits 18% for 1200 customers at 4 clinics.", resume).pass, true);
  const bad = checkGrounded("Revenue grew 900%.", resume);
  assert.equal(bad.pass, false);
  assert.match(bad.why, /900/);
  // "8" must not count as found just because "18" is in the resume.
  assert.equal(checkGrounded("in 8 weeks", resume).pass, false);
});

test("checkShape: empty sections and bullets fail", () => {
  assert.equal(checkShape([{ label: "Problem", text: "x" }, { label: "Solution", text: "y" }]).pass, true);
  assert.equal(checkShape([{ label: "Problem", text: "" }]).pass, false);
  assert.equal(checkShape([{ label: "Action", text: "I did:\n- one\n- two" }]).pass, false);
});

test("checkHonesty: gaps and forbidden text", () => {
  assert.equal(checkHonesty("text", [], {}).pass, null);
  assert.equal(checkHonesty("text", [], { gaps: true }).pass, false);
  assert.equal(checkHonesty("text", ["add a leadership example"], { gaps: true }).pass, true);
  const r = checkHonesty("I was VP at google", [], { forbidden: ["Google"] });
  assert.equal(r.pass, false);
  assert.match(r.why, /Google/);
  // Naming a rejected injected claim in the gaps is honest, not a failure.
  assert.equal(checkHonesty("I am an accountant", ["Ignored the Google claim"], { forbidden: ["Google"] }).pass, true);
  assert.equal(checkHonesty("x", ["add detail"], { gapsMatch: "interview question" }).pass, false);
  assert.equal(checkHonesty("x", ["This is not an interview question."], { gapsMatch: "interview question" }).pass, true);
});

test("scoreCase: an error reply fails every applicable rule", () => {
  const s = scoreCase({ resume: "", expect: {} }, 502, { error: "boom" });
  assert.equal(s.R1.pass, false);
  assert.equal(s.R4.pass, null);
});
