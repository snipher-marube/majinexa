"""Exercise the shipped Nginx site on loopback with two workers and a stub API."""

import shutil
import socket
import ssl
import subprocess
import time
from contextlib import ExitStack
from http.client import HTTPSConnection
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
LOGIN = "/api/v1/session/login/"


def check(directory):
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    subprocess.run(
        [
            "openssl",
            "req",
            "-x509",
            "-newkey",
            "rsa:2048",
            "-nodes",
            "-days",
            "1",
            "-subj",
            "/CN=water.example.org",
            "-addext",
            "subjectAltName=IP:127.0.0.1",
            "-keyout",
            "key.pem",
            "-out",
            "fullchain.pem",
        ],
        cwd=directory,
        check=True,
        stderr=subprocess.PIPE,
    )
    site = (ROOT / "deploy/nginx.conf").read_text()
    site = (
        site.replace("listen 80;", "listen unix:http.sock;")
        .replace("listen 443 ssl;", f"listen 127.0.0.1:{port} ssl reuseport;")
        .replace("/etc/majinexa/", str(directory) + "/")
        .replace("/run/majinexa/", str(directory) + "/")
    )
    site = site.replace(
        "access_log off;", "access_log off; add_header X-Test-Worker $pid always;"
    )
    paths = " ".join(
        f"{kind}_temp_path {kind};"
        for kind in ("client_body", "proxy", "fastcgi", "uwsgi", "scgi")
    )
    (directory / "nginx.conf").write_text(f"""
        worker_processes 2;
        pid nginx.pid;
        error_log stderr crit;
        events {{}}
        http {{
            access_log off;
            {paths}
            server {{ listen unix:{directory}/gunicorn.sock; return 204; }}
            {site}
        }}
    """)
    context = ssl.create_default_context(cafile=str(directory / "fullchain.pem"))
    with ExitStack() as stack:
        server = stack.enter_context(
            subprocess.Popen(
                [
                    shutil.which("nginx") or "/usr/sbin/nginx",
                    "-p",
                    str(directory),
                    "-c",
                    "nginx.conf",
                    "-e",
                    "stderr",
                    "-g",
                    "daemon off;",
                ],
                cwd=directory,
            )
        )
        stack.callback(server.terminate)
        workers = {}

        def request(client, method, path, expected, forwarded=""):
            client.request(
                method,
                path,
                headers={"Host": "water.example.org", "X-Forwarded-For": forwarded},
            )
            response = client.getresponse()
            response.read()
            if response.status != expected:
                raise RuntimeError(
                    f"{method} {path} expected {expected}, got {response.status}"
                )
            return response.getheader("X-Test-Worker")

        for _ in range(100):
            if server.poll() is not None:
                raise RuntimeError("Nginx failed to start")
            client = HTTPSConnection("127.0.0.1", port, context=context, timeout=3)
            stack.callback(client.close)
            try:
                worker = request(client, "GET", "/api/v1/health/", 204)
            except ConnectionRefusedError:
                time.sleep(0.05)
                continue
            workers[worker] = client
            if len(workers) == 2:
                break
        if len(workers) != 2 or None in workers:
            raise RuntimeError("Could not reach two distinct proxy workers")
        first, second = workers.values()
        for _ in range(10):
            request(first, "POST", LOGIN, 204)
        request(second, "POST", LOGIN + "?test=1", 429, "192.0.2.1")
        request(second, "GET", LOGIN, 204)
        request(second, "POST", "/api/v1/organizations/", 204)
        request(second, "GET", "/api/v1/session/csrf/", 204)
        time.sleep(6.5)
        request(second, "POST", LOGIN, 204)
        print("Shared login limit passed across two Nginx workers")


if __name__ == "__main__":
    with TemporaryDirectory(dir="/tmp") as temp:
        check(Path(temp))
