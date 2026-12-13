import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import unittest
import urllib.request
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]


class PetDeletionRestartTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="polivayka-test-"))
        for name in ("server.js", "catalogs.js", "package.json"):
            shutil.copy2(PROJECT / name, self.tmp / name)
        for name in ("lib", "public"):
            shutil.copytree(PROJECT / name, self.tmp / name)
        os.symlink(PROJECT / "node_modules", self.tmp / "node_modules")
        self.proc = None
        self.cookie = ""
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            self.port = sock.getsockname()[1]
        self.base = f"http://127.0.0.1:{self.port}"

    def tearDown(self):
        self.stop_server()
        shutil.rmtree(self.tmp)

    def start_server(self):
        env = dict(os.environ, HOST="127.0.0.1", PORT=str(self.port))
        self.proc = subprocess.Popen(
            ["node", "server.js"], cwd=self.tmp, env=env,
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        deadline = time.time() + 10
        while time.time() < deadline:
            try:
                if self.cookie:
                    self.request("/api/plants")
                else:
                    self.request("/api/auth/register", {"nick": "tester", "password": "secret"})
                return
            except Exception:
                time.sleep(0.1)
        self.fail("test server did not start")

    def stop_server(self):
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            self.proc.wait(timeout=5)
        self.proc = None

    def request(self, path, body=None, method=None):
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(self.base + path, data=data, method=method)
        req.add_header("Content-Type", "application/json")
        if self.cookie:
            req.add_header("Cookie", self.cookie)
        with urllib.request.urlopen(req, timeout=3) as response:
            cookie = response.headers.get("Set-Cookie")
            if cookie:
                self.cookie = cookie.split(";", 1)[0]
            raw = response.read()
            return json.loads(raw) if raw else None

    def test_deleted_seed_pet_does_not_return_after_restart(self):
        self.start_server()
        users = json.loads((self.tmp / "data/users.json").read_text())["users"]
        user_data = self.tmp / "data/users" / users[0]["id"] / "data.json"
        legacy = json.loads(user_data.read_text())
        legacy.pop("noAutoSeed", None)
        user_data.write_text(json.dumps(legacy))

        self.stop_server()
        self.start_server()
        pets = self.request("/api/plants")["pets"]
        self.assertIn("frodo", {pet["id"] for pet in pets})
        self.request("/api/pets/frodo", method="DELETE")
        self.assertNotIn("frodo", {pet["id"] for pet in self.request("/api/plants")["pets"]})

        self.stop_server()
        self.start_server()
        pets_after_restart = self.request("/api/plants")["pets"]
        self.assertNotIn("frodo", {pet["id"] for pet in pets_after_restart})


if __name__ == "__main__":
    unittest.main()
