#!/usr/bin/env python3
from __future__ import annotations

import json
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PORT = 8010
LATEST_SNAPSHOT: dict[str, str] | None = None


class PrototypeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        if self.path.split("?", 1)[0] == "/latest-snapshot":
            if not LATEST_SNAPSHOT:
                self.send_error(HTTPStatus.NOT_FOUND, "No snapshot captured yet")
                return

            encoded = json.dumps(LATEST_SNAPSHOT).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        super().do_GET()

    def do_POST(self) -> None:
        global LATEST_SNAPSHOT

        if self.path != "/import-snapshot":
            self.send_error(HTTPStatus.NOT_FOUND, "Unknown endpoint")
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(content_length).decode("utf-8", errors="replace")
        try:
            payload = json.loads(body or "{}")
        except json.JSONDecodeError:
            self.send_error(HTTPStatus.BAD_REQUEST, "Invalid JSON body")
            return

        html = str(payload.get("html", "")).strip()
        if not html:
            self.send_error(HTTPStatus.BAD_REQUEST, "Snapshot HTML is required")
            return

        LATEST_SNAPSHOT = {
            "url": str(payload.get("url", "")).strip(),
            "title": str(payload.get("title", "")).strip(),
            "html": html,
            "css": str(payload.get("css", "")),
            "js": str(payload.get("js", "")),
        }

        encoded = json.dumps({"ok": True}).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), PrototypeHandler)
    print(f"Serving extension prototype on http://127.0.0.1:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
