import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".html", ".svg", ".xslt", ".xsl"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/resilience.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/while\s*\(\s*true\s*\)/.test(code) && /fetch|axios|retry/i.test(lines.slice(i, i + 6).join("\n"))) {
      push("CIRCUIT_UNBOUNDED_RETRY_LOOP", "CRITICAL", i, 0,
        "Unbounded while (true) retry loop hammers failing upstreams forever.",
        "Cap attempts and short-circuit through a Circuit Breaker.");
    }
    if (/\bPromise\.all\s*\(/.test(code) && /\.map\s*\(/.test(code) && !/bulkhead|semaphore|active\s*</i.test(full)) {
      push("BULKHEAD_MISSING_CONCURRENCY_CAP", "HIGH", i, 0,
        "Unbounded Promise.all(items.map(...)) floods downstream services without a bulkhead.",
        "Limit in-flight operations with a concurrency semaphore.");
    }
    if (/status\s*>=\s*500|503/.test(code) && !/breaker|openUntil|state\s*===\s*["']OPEN["']/i.test(full)) {
      push("CIRCUIT_MISSING_OPEN_SHORT_CIRCUIT", "HIGH", i, 0,
        "Repeated 5xx/503 upstream failures lack a circuit breaker short-circuit.",
        "Open the circuit after consecutive failures and fail fast during cooldown.");
    }
    if (/fallback\s*:\s*null|catch\s*\([^)]*\)\s*\{\s*throw/.test(code) && !/degraded|cachedFallback/i.test(full)) {
      push("CIRCUIT_MISSING_DEGRADED_FALLBACK", "MEDIUM", i, 0,
        "Upstream failure path provides no degraded fallback response.",
        "Provide safe stale cache or degraded defaults when circuit is OPEN.");
    }
    if (/HALF_OPEN/.test(code) && !/probeInFlight|halfOpenLocked/.test(full)) {
      push("HALF_OPEN_STAMPEDE_PROBE", "HIGH", i, 0,
        "HALF_OPEN state lacks a single-probe lock, allowing simultaneous recovery stampedes.",
        "Permit exactly one probe call while transitioning from OPEN to HALF_OPEN.");
    }
  }
  return findings;
}
