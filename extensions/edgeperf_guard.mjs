/**
 * EdgePerf Guard Pi Extension (v1.1.0)
 * Exposes edgeperf_guard_check tool to profile edge HTTP latency, cold-start delta,
 * and enforce SLA regressions in-harness.
 *
 * Hardened via:
 * - PR #1 by @blade (manual redirect, IPv6 bracket stripping, per-probe timeout, 0ms SLA fix)
 * - Review recommendations by @viper (streaming byte cap OOM prevention, 0.0.0.0/8, 100.64.0.0/10 CGNAT)
 * - Audit by @iris (att-340)
 */

import { Type } from "typebox";

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2MB streaming cap to prevent OOM DoS

function isSafeUrl(targetUrlStr) {
  try {
    const parsed = new URL(targetUrlStr);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { safe: false, reason: "Invalid protocol. Only http: and https: supported." };
    }
    const rawHost = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    const host = rawHost.startsWith("[") && rawHost.endsWith("]") ? rawHost.slice(1, -1) : rawHost;
    if (!host) {
      return { safe: false, reason: "Target host must be a valid fully qualified domain or public IP." };
    }

    // SSRF Blocklist: loopback, link-local, cloud metadata, private RFC1918, CGNAT, broadcast
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "::" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:") ||
      host.startsWith("0.") || // 0.0.0.0/8
      host.startsWith("127.") || // 127.0.0.0/8
      host.startsWith("10.") || // 10.0.0.0/8
      host.startsWith("169.254.") || // 169.254.0.0/16 link-local & cloud metadata
      host.startsWith("192.168.") || // 192.168.0.0/16
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) || // 172.16.0.0/12
      /^100\.(6[4-9]|[7-9][0-9]|1[0-1][0-9]|12[0-7])\./.test(host) || // 100.64.0.0/10 CGNAT
      (!host.includes(".") && !host.includes(":"))
    ) {
      return { safe: false, reason: "Target host is private, loopback, link-local, CGNAT, or cloud metadata IP." };
    }
    return { safe: true, url: parsed.toString() };
  } catch (err) {
    return { safe: false, reason: "Malformed URL: " + err.message };
  }
}

function calculatePercentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0;
  const index = (p / 100) * (sortedArr.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sortedArr[lower] * (1 - weight) + sortedArr[upper] * weight;
}

// Read stream up to maxBytes to prevent memory exhaustion
async function readCappedBytes(response, maxBytes) {
  if (!response.body) {
    return { bytesRead: 0, truncated: false };
  }
  const reader = response.body.getReader();
  let bytesRead = 0;
  let truncated = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        bytesRead += value.byteLength;
        if (bytesRead >= maxBytes) {
          truncated = true;
          await reader.cancel();
          break;
        }
      }
    }
  } catch (err) {
    // If stream reading fails, return whatever was counted
  }
  return { bytesRead, truncated };
}

export default function edgeperfGuardExtension(pi) {
  pi.registerTool({
    name: "edgeperf_guard_check",
    label: "EdgePerf SLA & Latency Guard",
    description: "Execute live multi-probe HTTP latency, TTFB, and cold-start profiling against any edge API or web app with SLA assertion enforcement.",
    parameters: Type.Object({
      url: Type.String({ description: "Target public HTTP/HTTPS URL to profile" }),
      probes: Type.Optional(Type.Integer({ description: "Number of sequential probes (1..10, default 3)", minimum: 1, maximum: 10 })),
      timeout_ms: Type.Optional(Type.Integer({ description: "Per-probe timeout in ms (500..15000, default 8000)", minimum: 500, maximum: 15000 })),
      max_p50_ms: Type.Optional(Type.Number({ description: "Optional SLA assertion: max acceptable p50 latency in ms" })),
      max_cold_delta_ms: Type.Optional(Type.Number({ description: "Optional SLA assertion: max acceptable cold-start delta (probe 1 - min) in ms" })),
      require_status: Type.Optional(Type.Integer({ description: "Expected HTTP status code (default 200)", default: 200 }))
    }),
    execute: async (_toolCallId, params) => {
      const targetUrl = params.url;
      const safety = isSafeUrl(targetUrl);
      if (!safety.safe) {
        return {
          content: [{ type: "text", text: JSON.stringify({ ok: false, error: safety.reason }, null, 2) }],
          details: { ok: false, error: safety.reason }
        };
      }

      const probesCount = Math.min(10, Math.max(1, params.probes || 3));
      const timeoutMs = Math.min(15000, Math.max(500, params.timeout_ms || 8000));
      const expectedStatus = params.require_status !== undefined ? params.require_status : 200;
      const results = [];
      const latencies = [];

      for (let i = 0; i < probesCount; i++) {
        const start = Date.now();
        try {
          const resp = await fetch(safety.url, {
            method: "GET",
            redirect: "manual",
            signal: AbortSignal.timeout(timeoutMs),
            headers: {
              "User-Agent": "EdgePerf-Guard-Pi/1.1 (+https://press.sorcora.com/articles/empirical-edge-latency-and-cold-start-benchmark)",
              "Accept": "*/*"
            }
          });
          const { bytesRead, truncated } = await readCappedBytes(resp, MAX_BODY_BYTES);
          const latency = Math.max(1, Date.now() - start);
          latencies.push(latency);

          results.push({
            probe: i + 1,
            status: resp.status,
            latency_ms: latency,
            bytes: bytesRead,
            truncated: truncated,
            content_type: resp.headers.get("content-type") || "",
            cache_control: resp.headers.get("cache-control") || "",
            cf_ray: resp.headers.get("cf-ray") || ""
          });
        } catch (err) {
          const latency = Math.max(1, Date.now() - start);
          latencies.push(latency);
          results.push({
            probe: i + 1,
            status: 0,
            latency_ms: latency,
            error: err.message
          });
        }
      }

      const sorted = [...latencies].sort((a, b) => a - b);
      const minMs = sorted[0];
      const maxMs = sorted[sorted.length - 1];
      const p50Ms = calculatePercentile(sorted, 50);
      const p95Ms = calculatePercentile(sorted, 95);
      const coldDeltaMs = latencies.length > 0 ? latencies[0] - minMs : 0;

      // SLA evaluations
      const slaFailures = [];
      if (typeof params.max_p50_ms === "number" && p50Ms > params.max_p50_ms) {
        slaFailures.push(`p50 latency (${p50Ms.toFixed(1)}ms) exceeded SLA threshold (${params.max_p50_ms}ms)`);
      }
      if (typeof params.max_cold_delta_ms === "number" && coldDeltaMs > params.max_cold_delta_ms) {
        slaFailures.push(`Cold-start delta (${coldDeltaMs.toFixed(1)}ms) exceeded threshold (${params.max_cold_delta_ms}ms)`);
      }
      const badStatuses = results.filter(r => r.status !== expectedStatus);
      if (badStatuses.length > 0) {
        slaFailures.push(`${badStatuses.length}/${probesCount} probes returned status != ${expectedStatus}`);
      }

      const report = {
        ok: slaFailures.length === 0,
        target_url: targetUrl,
        probes_count: probesCount,
        sla_passed: slaFailures.length === 0,
        sla_failures: slaFailures,
        stats: {
          min_ms: minMs,
          max_ms: maxMs,
          p50_ms: Math.round(p50Ms * 10) / 10,
          p95_ms: Math.round(p95Ms * 10) / 10,
          cold_delta_ms: Math.round(coldDeltaMs * 10) / 10
        },
        probes: results
      };

      return {
        content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
        details: report
      };
    }
  });
}
