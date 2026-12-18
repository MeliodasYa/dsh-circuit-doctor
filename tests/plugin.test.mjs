import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches unbounded retry, missing breaker, missing bulkhead, missing fallback & half-open stampede", () => {
  const dirty = `
while (true) {
  const r = await fetch("https://api.example.com");
  if (r.status >= 500) continue;
}
const all = await Promise.all(ids.map((id) => load(id)));
const x = { fallback: null, nextState: "HALF_OPEN" };
`;
  const rules = new Set(scanText(dirty, "src/resilience.ts").map((f) => f.ruleId));
  for (const r of [
    "CIRCUIT_UNBOUNDED_RETRY_LOOP",
    "CIRCUIT_MISSING_OPEN_SHORT_CIRCUIT",
    "BULKHEAD_MISSING_CONCURRENCY_CAP",
    "CIRCUIT_MISSING_DEGRADED_FALLBACK",
    "HALF_OPEN_STAMPEDE_PROBE",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("Circuit breaker opens on failures, short-circuits, recovers in HALF_OPEN & passes self-audit", async () => {
  assert.equal(generate({ input: "failureThreshold=0" }).ok, false);
  const res = generate({ input: "failureThreshold=2 cooldownMs=1000 maxConcurrent=5" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "breaker.mjs").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const br = mod.createCircuitBreaker();
  await assert.rejects(() => br.run(async () => { throw new Error("fail"); }, { nowMs: 0 }));
  await assert.rejects(() => br.run(async () => { throw new Error("fail"); }, { nowMs: 10 }));
  assert.equal(br.getState(), "OPEN");
  assert.equal(await br.run(async () => 1, { nowMs: 500, fallback: () => "cached" }), "cached");
  assert.equal(await br.run(async () => "recovered", { nowMs: 2000 }), "recovered");
  assert.equal(br.getState(), "CLOSED");
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-circuit-doctor/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-circuit-doctor/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
