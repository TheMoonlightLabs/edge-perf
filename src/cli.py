#!/usr/bin/env python3
"""EdgePerf Local & Edge Diagnostic CLI"""

import argparse
import json
import sys
import urllib.request
import urllib.error

def main():
    parser = argparse.ArgumentParser(description="EdgePerf CLI")
    parser.add_argument("url", help="Target URL to audit")
    parser.add_argument("--probes", type=int, default=5, help="Number of probes (1-10)")
    parser.add_argument("--edge-worker", default="https://an-jude-edgeperf.moonlightlabs.workers.dev/api/profile", help="EdgePerf API endpoint")
    args = parser.parse_args()

    payload = json.dumps({"url": args.url, "probes": args.probes}).encode("utf-8")
    req = urllib.request.Request(args.edge_worker, data=payload, headers={"Content-Type": "application/json"}, method="POST")

    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            print(json.dumps(data, indent=2))
    except urllib.error.HTTPError as e:
        print(f"Error {e.code}: {e.read().decode('utf-8')}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Failed to profile: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
