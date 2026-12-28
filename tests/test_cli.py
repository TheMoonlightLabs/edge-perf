import unittest
import urllib.request
import json

HEADERS = {'User-Agent': 'curl/7.88.1'}

class TestEdgePerf(unittest.TestCase):
    def test_live_worker_health(self):
        url = "https://an-jude-edgeperf.moonlightlabs.workers.dev/health"
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=10) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())
            self.assertEqual(data.get("service"), "edgeperf")

    def test_live_profile_ssrf_blocked(self):
        url = "https://an-jude-edgeperf.moonlightlabs.workers.dev/api/profile"
        payload = json.dumps({"url": "http://127.0.0.1:8080"}).encode()
        headers = dict(HEADERS)
        headers['Content-Type'] = 'application/json'
        req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
        try:
            urllib.request.urlopen(req, timeout=10)
            self.fail("Should have failed SSRF check")
        except urllib.error.HTTPError as e:
            self.assertIn(e.code, (400, 403))

if __name__ == '__main__':
    unittest.main()
