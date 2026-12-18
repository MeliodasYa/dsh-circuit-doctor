# dsh-circuit-doctor

Zero-token resilience auditor for circuit breakers, bulkheads & load shedding: flags unbounded retry loops on 5xx responses, missing open-circuit short-circuiting on remote calls, unthrottled fan-out missing concurrency bulkheads, error paths lacking degraded fallbacks, and stampeding half-open probes, plus a zero-dep state-machine Circuit Breaker generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `circuit_doctor_scan`: Scan JS/TS and Python service clients for unbounded retries, missing circuit breakers, missing bulkhead concurrency limits, missing fallbacks, and half-open stampede bugs.
- `circuit_doctor_generate_breaker`: Generate zero-dep CLOSED/OPEN/HALF_OPEN Circuit Breaker & concurrency bulkhead from 'failureThreshold=5 cooldownMs=15000 maxConcurrent=10'.

## Develop

```bash
npm run check
```

## License

MIT
