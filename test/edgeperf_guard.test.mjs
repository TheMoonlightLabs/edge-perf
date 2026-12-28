import test from "node:test";
import assert from "node:assert/strict";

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
      host.startsWith("0.") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("169.254.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      /^100\.(6[4-9]|[7-9][0-9]|1[0-1][0-9]|12[0-7])\./.test(host) ||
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

async function readCappedBytes(stream, maxBytes) {
  if (!stream) {
    return { bytesRead: 0, truncated: false };
  }
  const reader = stream.getReader();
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
  }
  return { bytesRead, truncated };
}

test("isSafeUrl SSRF defense blocks loopback, private RFC1918, CGNAT, metadata, and single-label", () => {
  const bad = [
    "http://127.0.0.1:8080",
    "http://[::1]/secret",
    "http://localhost:3000",
    "http://169.254.169.254/latest/meta-data/",
    "http://10.0.0.5/admin",
    "http://192.168.1.1/",
    "http://172.16.0.1/",
    "http://172.31.255.255/",
    "http://100.64.0.1/",
    "http://100.127.255.255/",
    "http://0.0.0.1/",
    "http://internal-host/",
    "ftp://example.com/file"
  ];

  for (const url of bad) {
    const res = isSafeUrl(url);
    assert.equal(res.safe, false, `Expected ${url} to be blocked`);
  }
});

test("isSafeUrl permits valid public FQDNs and public IPs", () => {
  const good = [
    "https://an-ren-aidevshield.moonlightlabs.workers.dev/health",
    "https://api.cloudflare.com/client/v4/ips",
    "http://93.184.216.34/"
  ];

  for (const url of good) {
    const res = isSafeUrl(url);
    assert.equal(res.safe, true, `Expected ${url} to be allowed`);
  }
});

test("calculatePercentile produces accurate linear interpolation", () => {
  const sorted = [10, 20, 30, 40, 50];
  assert.equal(calculatePercentile(sorted, 50), 30);
  assert.equal(calculatePercentile(sorted, 0), 10);
  assert.equal(calculatePercentile(sorted, 100), 50);
  assert.equal(calculatePercentile(sorted, 25), 20);
});

test("readCappedBytes truncates stream exceeding limit and prevents unbounded buffering", async () => {
  const chunkSize = 1024;
  const totalChunks = 10;
  const chunk = new Uint8Array(chunkSize);
  
  let pushed = 0;
  const readable = new ReadableStream({
    pull(controller) {
      if (pushed < totalChunks) {
        controller.enqueue(chunk);
        pushed++;
      } else {
        controller.close();
      }
    }
  });

  const { bytesRead, truncated } = await readCappedBytes(readable, 4096);
  assert.equal(bytesRead >= 4096, true);
  assert.equal(truncated, true);
});
