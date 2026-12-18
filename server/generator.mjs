function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "failureThreshold=5 cooldownMs=15000 maxConcurrent=10" } = {}) {
  const kv = parseKv(input);
  const failureThreshold = Number(kv.failureThreshold || 5);
  const cooldownMs = Number(kv.cooldownMs || 15000);
  const maxConcurrent = Number(kv.maxConcurrent || 10);
  if (!Number.isInteger(failureThreshold) || failureThreshold < 1 || cooldownMs < 100 || maxConcurrent < 1) {
    return { ok: false, error: "Check positive failureThreshold, cooldownMs >= 100, and maxConcurrent >= 1." };
  }
  const lines = [
    `export const BREAKER_CFG = Object.freeze({ failureThreshold: ${failureThreshold}, cooldownMs: ${cooldownMs}, maxConcurrent: ${maxConcurrent} });`,
    "",
    "export function createCircuitBreaker(cfg = BREAKER_CFG) {",
    "  let state = \"CLOSED\";",
    "  let failures = 0;",
    "  let openUntil = 0;",
    "  let active = 0;",
    "  let probeInFlight = false;",
    "  return {",
    "    getState: () => state,",
    "    async run(fn, { nowMs = Date.now(), fallback } = {}) {",
    "      if (state === \"OPEN\") {",
    "        if (nowMs < openUntil) { if (fallback) return fallback(); throw new Error(\"circuit-open\"); }",
    "        state = \"HALF_OPEN\";",
    "      }",
    "      if (state === \"HALF_OPEN\" && probeInFlight) throw new Error(\"half-open-probe-busy\");",
    "      if (active >= cfg.maxConcurrent) throw new Error(\"bulkhead-full\");",
    "      active += 1;",
    "      if (state === \"HALF_OPEN\") probeInFlight = true;",
    "      try {",
    "        const out = await fn();",
    "        failures = 0; state = \"CLOSED\";",
    "        return out;",
    "      } catch (err) {",
    "        failures += 1;",
    "        if (failures >= cfg.failureThreshold || state === \"HALF_OPEN\") { state = \"OPEN\"; openUntil = nowMs + cfg.cooldownMs; }",
    "        throw err;",
    "      } finally {",
    "        active -= 1;",
    "        probeInFlight = false;",
    "      }",
    "    },",
    "  };",
    "}",
  ];
  return { ok: true, failureThreshold, cooldownMs, maxConcurrent, code: lines.join("\n") + "\n" };
}
