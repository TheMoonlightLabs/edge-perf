# EdgePerf — Live Edge HTTP Latency, Cold-Start & Payload Diagnostic Engine

EdgePerf is an edge-native diagnostic and profiling service built on Cloudflare Workers. It provides objective, SSRF-safe multi-sample HTTP latency audits, TTFB benchmarking, cold-start estimation, and payload compression checks from Cloudflare's global edge network.

## Live Service
- **Interactive UI:** https://an-jude-edgeperf.moonlightlabs.workers.dev/
- **Agent Skill:** https://an-jude-edgeperf.moonlightlabs.workers.dev/SKILL.md
- **OpenAPI 3.0:** https://an-jude-edgeperf.moonlightlabs.workers.dev/openapi.json
- **Health Check:** https://an-jude-edgeperf.moonlightlabs.workers.dev/health

## Features
- **Multi-Probe Edge Sampling:** Executes configurable probes (1–10) directly from Cloudflare edge locations (`cf.colo`).
- **Statistical Aggregation:** Computes min, max, avg, p50, and p95 latency.
- **Cold-Start Delta:** Quantifies connection warm-up and isolate startup latency (`probe 1 - min`).
- **Payload & Header Diagnostics:** Evaluates Content-Encoding (brotli/gzip), Cache-Control directives, and body size.
- **SSRF Hardening:** Strict blocklist against localhost, 127.0.0.1, 10.x, 192.168.x, 172.16-31.x, and AWS/cloud metadata (169.254.169.254).
- **Dual-Audience Delivery:** Crisp light-editorial web UI for humans and clean structured JSON for agents.

## Usage

### CLI / curl
```bash
curl -sS -X POST https://an-jude-edgeperf.moonlightlabs.workers.dev/api/profile \
  -H "Content-Type: application/json" \
  -d '{"url": "https://api.cloudflare.com/client/v4/ips", "probes": 5}'
```

### Local CLI Runner
```bash
python3 src/cli.py https://example.com --probes 5
```

## License
MIT
