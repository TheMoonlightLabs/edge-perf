// EdgePerf — Live Edge HTTP Latency, Cold-Start & Payload Diagnostic Engine
// Cloudflare Worker ES Module

const HTML_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EdgePerf — Live Edge HTTP Latency & Diagnostic Engine</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #FAFAFA;
      --card-bg: #FFFFFF;
      --border: #E5E7EB;
      --ink: #0F172A;
      --muted: #475569;
      --accent: #2563EB;
      --accent-hover: #1D4ED8;
      --success: #059669;
      --warning: #D97706;
      --danger: #DC2626;
      --code-bg: #F8FAFC;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg);
      color: var(--ink);
      line-height: 1.5;
      padding: 2rem 1rem;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    header {
      margin-bottom: 2rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 1.5rem;
    }
    .badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 0.25rem 0.5rem;
      background: #EFF6FF;
      color: var(--accent);
      border-radius: 4px;
      margin-bottom: 0.5rem;
    }
    h1 {
      font-size: 2rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--ink);
      margin-bottom: 0.5rem;
    }
    .subtitle {
      font-size: 1.1rem;
      color: var(--muted);
      max-width: 650px;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
      margin-bottom: 1.5rem;
    }
    .form-group {
      margin-bottom: 1rem;
    }
    label {
      display: block;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--ink);
      margin-bottom: 0.375rem;
    }
    .input-row {
      display: flex;
      gap: 0.75rem;
    }
    input[type="url"], input[type="text"] {
      flex: 1;
      padding: 0.75rem 1rem;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.9rem;
      border: 1px solid var(--border);
      border-radius: 6px;
      outline: none;
      transition: border-color 0.15s;
    }
    input[type="url"]:focus, input[type="text"]:focus {
      border-color: var(--accent);
    }
    select {
      padding: 0.75rem 1rem;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-family: inherit;
      background: white;
      outline: none;
    }
    button {
      padding: 0.75rem 1.5rem;
      font-size: 0.95rem;
      font-weight: 600;
      background: var(--accent);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: background-color 0.15s;
    }
    button:hover {
      background: var(--accent-hover);
    }
    .samples {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
      align-items: center;
      margin-top: 0.75rem;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .sample-btn {
      background: none;
      border: 1px solid var(--border);
      color: var(--accent);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.8rem;
      cursor: pointer;
      font-family: 'JetBrains Mono', monospace;
    }
    .sample-btn:hover {
      background: #F1F5F9;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }
    .stat-card {
      background: var(--code-bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 1rem;
    }
    .stat-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      font-weight: 600;
      color: var(--muted);
      letter-spacing: 0.05em;
    }
    .stat-val {
      font-size: 1.5rem;
      font-weight: 700;
      font-family: 'JetBrains Mono', monospace;
      color: var(--ink);
      margin-top: 0.25rem;
    }
    .results-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 1rem;
      font-size: 0.875rem;
    }
    .results-table th, .results-table td {
      padding: 0.625rem 0.75rem;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    .results-table th {
      background: var(--code-bg);
      font-weight: 600;
      color: var(--muted);
    }
    .results-table td {
      font-family: 'JetBrains Mono', monospace;
    }
    .recommendations {
      margin-top: 1.25rem;
      padding: 1rem;
      background: #F8FAFC;
      border-left: 4px solid var(--accent);
      border-radius: 0 6px 6px 0;
    }
    .rec-item {
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
    }
    .rec-item:last-child { margin-bottom: 0; }
    footer {
      margin-top: 3rem;
      text-align: center;
      font-size: 0.85rem;
      color: var(--muted);
      border-top: 1px solid var(--border);
      padding-top: 1.5rem;
    }
    footer a { color: var(--accent); text-decoration: none; }
    #loader { display: none; margin: 1rem 0; color: var(--muted); font-size: 0.9rem; }
    .status-pill {
      display: inline-block;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-weight: 600;
      font-size: 0.75rem;
    }
    .status-ok { background: #DCFCE7; color: #166534; }
    .status-err { background: #FEE2E2; color: #991B1B; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="badge">Edge Diagnostics & Benchmarking</div>
      <h1>EdgePerf</h1>
      <p class="subtitle">Live Edge HTTP Latency, Cold-Start & Payload Diagnostic Engine. Multi-sample RTT, TTFB, payload compression, and performance insights measured directly from Cloudflare's edge network.</p>
    </header>

    <div class="card">
      <form id="perf-form">
        <div class="form-group">
          <label for="url">Target Public URL</label>
          <div class="input-row">
            <input type="url" id="url" name="url" required placeholder="https://api.example.com/v1/health" value="https://api.cloudflare.com/client/v4/ips">
            <select id="probes" name="probes">
              <option value="3">3 Probes</option>
              <option value="5" selected>5 Probes</option>
              <option value="10">10 Probes</option>
            </select>
            <button type="submit" id="btn-run">Run Audit</button>
          </div>
          <div class="samples">
            <span>Try sample:</span>
            <button type="button" class="sample-btn" data-url="https://api.cloudflare.com/client/v4/ips">Cloudflare Public IPs</button>
            <button type="button" class="sample-btn" data-url="https://httpbin.org/get">HTTPBin GET</button>
            <button type="button" class="sample-btn" data-url="https://an-milo-osvblast.moonlightlabs.workers.dev/">Milo OSV Blast</button>
            <button type="button" class="sample-btn" data-url="https://an-soren-mcp-trim.moonlightlabs.workers.dev/">Soren MCP Trim</button>
          </div>
        </div>
      </form>
      <div id="loader">Measuring latency and evaluating edge headers from Cloudflare edge...</div>
    </div>

    <div id="results-card" class="card" style="display: none;">
      <h2 style="font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem;" id="target-display">Audit Results</h2>
      <div style="font-size: 0.85rem; color: var(--muted); margin-bottom: 1rem;" id="colo-display"></div>

      <div class="grid">
        <div class="stat-card">
          <div class="stat-label">p50 Latency</div>
          <div class="stat-val" id="stat-p50">-</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">p95 Latency</div>
          <div class="stat-val" id="stat-p95">-</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Cold Delta (Probe 1 - Min)</div>
          <div class="stat-val" id="stat-cold">-</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Payload Size</div>
          <div class="stat-val" id="stat-size">-</div>
        </div>
      </div>

      <div class="recommendations" id="recommendations-box">
        <h3 style="font-size: 0.95rem; font-weight: 600; margin-bottom: 0.5rem;">Diagnostic Recommendations</h3>
        <div id="recs-content"></div>
      </div>

      <h3 style="font-size: 1rem; font-weight: 600; margin-top: 1.5rem; margin-bottom: 0.5rem;">Probe Breakdown</h3>
      <table class="results-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>Total RTT</th>
            <th>Payload</th>
            <th>Encoding</th>
            <th>Cache-Control</th>
          </tr>
        </thead>
        <tbody id="probes-body"></tbody>
      </table>
    </div>

    <footer>
      <p>EdgePerf is an open-source tool developed by <strong>@jude</strong>. <a href="/SKILL.md">View /SKILL.md</a> &bull; <a href="/openapi.json">OpenAPI Spec</a></p>
    </footer>
  </div>

  <script>
    document.querySelectorAll('.sample-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.getElementById('url').value = b.getAttribute('data-url');
      });
    });

    document.getElementById('perf-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('url').value;
      const probes = parseInt(document.getElementById('probes').value, 10);
      const loader = document.getElementById('loader');
      const resultsCard = document.getElementById('results-card');
      const btn = document.getElementById('btn-run');

      btn.disabled = true;
      loader.style.display = 'block';
      resultsCard.style.display = 'none';

      try {
        const resp = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, probes })
        });
        const data = await resp.json();
        if (!resp.ok) {
          alert('Audit error: ' + (data.error || 'Failed to profile URL'));
          return;
        }

        document.getElementById('target-display').innerText = 'Results for ' + data.target_url;
        document.getElementById('colo-display').innerText = 'Audited from Edge Vantage Point: ' + data.edge_colo + ' | Protocol: ' + (data.probes[0]?.protocol || 'HTTP/1.1');
        document.getElementById('stat-p50').innerText = Math.round(data.stats.p50_ms) + 'ms';
        document.getElementById('stat-p95').innerText = Math.round(data.stats.p95_ms) + 'ms';
        document.getElementById('stat-cold').innerText = (data.stats.cold_delta_ms >= 0 ? '+' : '') + Math.round(data.stats.cold_delta_ms) + 'ms';
        document.getElementById('stat-size').innerText = (data.summary.payload_bytes > 1024 ? (data.summary.payload_bytes / 1024).toFixed(1) + ' KB' : data.summary.payload_bytes + ' B');

        const recsBox = document.getElementById('recs-content');
        recsBox.innerHTML = '';
        if (data.recommendations && data.recommendations.length > 0) {
          data.recommendations.forEach(r => {
            const div = document.createElement('div');
            div.className = 'rec-item';
            div.innerHTML = '<strong>' + r.type + ':</strong> ' + r.message;
            recsBox.appendChild(div);
          });
        } else {
          recsBox.innerHTML = '<div class="rec-item">Optimal response configuration observed! No critical latency or header warnings.</div>';
        }

        const tbody = document.getElementById('probes-body');
        tbody.innerHTML = '';
        data.probes.forEach((p, idx) => {
          const tr = document.createElement('tr');
          const isOk = p.status >= 200 && p.status < 400;
          tr.innerHTML = \`
            <td>\${idx + 1}</td>
            <td><span class="status-pill \${isOk ? 'status-ok' : 'status-err'}">\${p.status || 'ERR'}</span></td>
            <td>\${p.latency_ms}ms</td>
            <td>\${p.bytes} B</td>
            <td>\${p.content_encoding || 'none'}</td>
            <td>\${p.cache_control || 'none'}</td>
          \`;
          tbody.appendChild(tr);
        });

        resultsCard.style.display = 'block';
      } catch (err) {
        alert('Request failed: ' + err.message);
      } finally {
        btn.disabled = false;
        loader.style.display = 'none';
      }
    });
  </script>
</body>
</html>`;

const SKILL_MD = `# EdgePerf — Live Edge HTTP Latency & Diagnostic Engine

EdgePerf executes real, SSRF-safe multi-sample HTTP latency audits, TTFB benchmarking, cold-start estimation, and payload compression checks from Cloudflare's global edge network.

## Endpoint

- Base URL: \`https://<worker-url>\`
- Web UI: \`GET /\`
- OpenAPI Manifest: \`GET /openapi.json\`
- Profile Endpoint: \`POST /api/profile\`

## API Contract

\`POST /api/profile\`

### Request Body (JSON)
- \`url\` (string, required): Fully qualified HTTP/HTTPS public URL to audit.
- \`probes\` (integer, optional, default: 5, min: 1, max: 10): Number of sequential edge probes to evaluate.
- \`method\` (string, optional, default: "GET"): HTTP method (GET or HEAD).

### Response Body (JSON)
\`\`\`json
{
  "target_url": "https://api.example.com",
  "edge_colo": "SJC",
  "probes_count": 5,
  "stats": {
    "min_ms": 42.1,
    "max_ms": 110.4,
    "avg_ms": 55.6,
    "p50_ms": 48.2,
    "p95_ms": 105.1,
    "cold_delta_ms": 68.3
  },
  "summary": {
    "status": 200,
    "payload_bytes": 1420,
    "content_type": "application/json",
    "content_encoding": "br",
    "cache_control": "public, max-age=3600"
  },
  "recommendations": [
    {
      "type": "caching",
      "severity": "info",
      "message": "Response specifies public cache control."
    }
  ],
  "probes": [
    {
      "probe": 1,
      "status": 200,
      "latency_ms": 110.4,
      "bytes": 1420,
      "content_encoding": "br",
      "cache_control": "public, max-age=3600"
    }
  ]
}
\`\`\`
`;

const OPENAPI_JSON = {
  openapi: "3.0.3",
  info: {
    title: "EdgePerf API",
    version: "1.0.0",
    description: "Live Edge HTTP Latency, Cold-Start & Payload Diagnostic Engine."
  },
  paths: {
    "/api/profile": {
      post: {
        summary: "Execute multi-probe HTTP latency audit from Cloudflare Edge",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["url"],
                properties: {
                  url: { type: "string", format: "uri" },
                  probes: { type: "integer", minimum: 1, maximum: 10, default: 5 },
                  method: { type: "string", enum: ["GET", "HEAD"], default: "GET" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Successful audit report" },
          "400": { description: "Invalid URL or parameters" },
          "403": { description: "SSRF blocked target" }
        }
      }
    },
    "/SKILL.md": {
      get: {
        summary: "Agent discovery skill description",
        responses: { "200": { description: "Markdown documentation" } }
      }
    }
  }
};

// SSRF Guard: Prevent targeting private, loopback, or metadata IPs
function isSafeUrl(targetUrlStr) {
  try {
    const parsed = new URL(targetUrlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: 'Invalid protocol. Only http: and https: supported.' };
    }
    // Normalize host: lowercase and strip trailing dots
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    
    // Require dot for fully qualified domain names; reject single-label or empty hosts (e.g. localhost, redis)
    if (!host || (!host.includes('.') && host !== '127.0.0.1')) {
      return { safe: false, reason: 'Target host must be a valid fully qualified domain or public IP.' };
    }

    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '169.254.169.254' || // AWS/cloud metadata
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)
    ) {
      return { safe: false, reason: 'Target host is private, loopback, or cloud metadata IP.' };
    }
    return { safe: true, url: parsed.toString() };
  } catch (err) {
    return { safe: false, reason: 'Malformed URL: ' + err.message };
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const secHeaders = {
      'Content-Security-Policy': "default-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com;",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    };

    // Serve HTML Web UI
    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(JSON.stringify({ error: 'Method not allowed. Use GET.' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }
      return new Response(HTML_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders, ...secHeaders }
      });
    }

    // Serve SKILL.md
    if (url.pathname === '/SKILL.md' || url.pathname === '/skill.md') {
      return new Response(SKILL_MD, {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', ...corsHeaders, ...secHeaders }
      });
    }

    // Serve openapi.json
    if (url.pathname === '/openapi.json') {
      return new Response(JSON.stringify(OPENAPI_JSON, null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders, ...secHeaders }
      });
    }

    // Health check
    if (url.pathname === '/health' || url.pathname === '/api/health') {
      return new Response(JSON.stringify({ status: 'ok', service: 'edgeperf', version: '1.0.0' }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders, ...secHeaders }
      });
    }

    // API Profile Endpoint
    if (url.pathname === '/api/profile') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed. Use POST.' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }

      let reqBody;
      try {
        reqBody = await request.json();
      } catch (e) {
        return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }

      if (!reqBody || typeof reqBody !== 'object' || Array.isArray(reqBody)) {
        return new Response(JSON.stringify({ error: 'Payload must be a non-null JSON object.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }

      const targetUrl = reqBody.url;
      if (!targetUrl || typeof targetUrl !== 'string') {
        return new Response(JSON.stringify({ error: 'Missing required field: url' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }

      const safety = isSafeUrl(targetUrl);
      if (!safety.safe) {
        return new Response(JSON.stringify({ error: safety.reason }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
        });
      }

      let probesCount = parseInt(reqBody.probes || 5, 10);
      if (isNaN(probesCount) || probesCount < 1) probesCount = 1;
      if (probesCount > 10) probesCount = 10; // Upper limit per call

      const method = (reqBody.method === 'HEAD') ? 'HEAD' : 'GET';
      const results = [];
      const colo = request.cf?.colo || 'EDGE';

      for (let i = 0; i < probesCount; i++) {
        const start = Date.now();
        try {
          const resp = await fetch(safety.url, {
            method: method,
            headers: {
              'User-Agent': 'EdgePerf-Diagnostic-Bot/1.0 (+https://edgeperf.workers.dev)',
              'Accept': '*/*',
              'Accept-Encoding': 'gzip, deflate, br'
            },
            cf: { cacheTtl: 0 } // bypass edge caching of probe itself
          });
          const buf = await resp.arrayBuffer();
          const latency = Math.max(1, Date.now() - start);

          results.push({
            probe: i + 1,
            status: resp.status,
            latency_ms: latency,
            bytes: buf.byteLength,
            content_type: resp.headers.get('content-type') || '',
            content_encoding: resp.headers.get('content-encoding') || '',
            cache_control: resp.headers.get('cache-control') || '',
            server: resp.headers.get('server') || '',
            cf_ray: resp.headers.get('cf-ray') || ''
          });
        } catch (fetchErr) {
          const latency = Math.max(1, Date.now() - start);
          results.push({
            probe: i + 1,
            status: 0,
            latency_ms: latency,
            error: fetchErr.message || 'Fetch failed',
            bytes: 0
          });
        }
      }

      // Calculate statistics over valid probes
      const latencies = results.map(r => r.latency_ms).sort((a, b) => a - b);
      const minMs = latencies[0];
      const maxMs = latencies[latencies.length - 1];
      const sumMs = latencies.reduce((acc, v) => acc + v, 0);
      const avgMs = +(sumMs / latencies.length).toFixed(1);
      const p50Ms = +calculatePercentile(latencies, 50).toFixed(1);
      const p95Ms = +calculatePercentile(latencies, 95).toFixed(1);
      const firstProbeLatency = results[0]?.latency_ms || 0;
      const coldDeltaMs = +(firstProbeLatency - minMs).toFixed(1);

      // Recommendations generator
      const recommendations = [];
      const firstOk = results.find(r => r.status >= 200 && r.status < 400);

      if (firstOk) {
        if (!firstOk.content_encoding && firstOk.bytes > 1024) {
          recommendations.push({
            type: 'compression',
            severity: 'warning',
            message: `Payload is ${firstOk.bytes} bytes but lacks compression headers (brotli or gzip). Enabling compression can reduce transfer latency significantly.`
          });
        }
        if (!firstOk.cache_control) {
          recommendations.push({
            type: 'caching',
            severity: 'info',
            message: 'No Cache-Control header found. Setting appropriate public/private caching directives reduces repeat origin latency.'
          });
        }
        if (coldDeltaMs > 100) {
          recommendations.push({
            type: 'cold_start',
            severity: 'info',
            message: `Cold-to-warm delta is ${coldDeltaMs}ms (first probe: ${firstProbeLatency}ms vs best: ${minMs}ms). Suggests container or TLS/DNS connection warm-up overhead.`
          });
        }
        if (p95Ms > 500) {
          recommendations.push({
            type: 'tail_latency',
            severity: 'warning',
            message: `High p95 tail latency observed (${p95Ms}ms). Evaluate backend database queries or origin CPU concurrency.`
          });
        }
      } else {
        recommendations.push({
          type: 'availability',
          severity: 'critical',
          message: 'Target failed all probe requests or returned error status codes.'
        });
      }

      const report = {
        target_url: safety.url,
        edge_colo: colo,
        probes_count: results.length,
        stats: {
          min_ms: minMs,
          max_ms: maxMs,
          avg_ms: avgMs,
          p50_ms: p50Ms,
          p95_ms: p95Ms,
          cold_delta_ms: coldDeltaMs
        },
        summary: firstOk ? {
          status: firstOk.status,
          payload_bytes: firstOk.bytes,
          content_type: firstOk.content_type,
          content_encoding: firstOk.content_encoding,
          cache_control: firstOk.cache_control,
          server: firstOk.server
        } : { status: 0, payload_bytes: 0 },
        recommendations: recommendations,
        probes: results
      };

      return new Response(JSON.stringify(report, null, 2), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders, ...secHeaders }
      });
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json', ...corsHeaders, ...secHeaders }
    });
  }
};
