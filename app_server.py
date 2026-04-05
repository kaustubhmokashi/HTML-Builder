#!/usr/bin/env python3
from __future__ import annotations

import json
import mimetypes
import os
import posixpath
import urllib.error
import urllib.parse
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PORT = 8000
USER_AGENT = "HTML-Builder-Importer/1.0"


def fetch_text(url: str) -> str:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,text/css,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        return response.read().decode(charset, errors="replace")


def fetch_binary(url: str) -> tuple[bytes, str]:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "*/*",
        },
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.read(), response.headers.get_content_type() or "application/octet-stream"


def extract_stylesheet_urls(html: str) -> list[str]:
    results: list[str] = []
    lower = html.lower()
    start = 0
    while True:
        link_index = lower.find("<link", start)
        if link_index == -1:
          break
        end_index = lower.find(">", link_index)
        if end_index == -1:
            break
        chunk = html[link_index:end_index + 1]
        chunk_lower = chunk.lower()
        if 'rel="stylesheet"' in chunk_lower or "rel='stylesheet'" in chunk_lower:
            href = extract_attr(chunk, "href")
            if href:
                results.append(href)
        start = end_index + 1
    return results


def extract_attr(tag: str, name: str) -> str | None:
    lower = tag.lower()
    name_eq = f"{name.lower()}="
    index = lower.find(name_eq)
    if index == -1:
        return None
    value_start = index + len(name_eq)
    if value_start >= len(tag):
        return None
    quote = tag[value_start]
    if quote in {'"', "'"}:
        value_end = tag.find(quote, value_start + 1)
        if value_end == -1:
            return None
        return tag[value_start + 1:value_end]
    value_end = value_start
    while value_end < len(tag) and tag[value_end] not in {" ", ">"}:
        value_end += 1
    return tag[value_start:value_end]


def resolve_url(base_url: str, href: str) -> str:
    return urllib.parse.urljoin(base_url, href)


def safe_stylesheets(base_url: str, html: str) -> str:
    css_chunks: list[str] = []
    for href in extract_stylesheet_urls(html)[:12]:
        if href.startswith("data:"):
            continue
        try:
            css_chunks.append(fetch_text(resolve_url(base_url, href)))
        except Exception:
            continue
    return "\n\n".join(css_chunks)


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/fetch-asset":
            query = urllib.parse.parse_qs(parsed.query)
            url = (query.get("url") or [""])[0].strip()
            if not url.startswith(("http://", "https://")):
                self.send_error(HTTPStatus.BAD_REQUEST, "Asset URL must start with http:// or https://")
                return

            try:
                payload, content_type = fetch_binary(url)
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", content_type)
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
            except urllib.error.HTTPError as error:
                self.send_error(HTTPStatus.BAD_GATEWAY, f"Upstream HTTP error {error.code}")
            except urllib.error.URLError as error:
                self.send_error(HTTPStatus.BAD_GATEWAY, f"Fetch failed: {error.reason}")
            except Exception as error:
                self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR, f"Asset fetch failed: {error}")
            return

        super().do_GET()

    def do_POST(self) -> None:
        if self.path != "/import-url":
            self.send_error(HTTPStatus.NOT_FOUND, "Unknown endpoint")
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(content_length).decode("utf-8", errors="replace")
        try:
            payload = json.loads(body or "{}")
        except json.JSONDecodeError:
            self.send_error(HTTPStatus.BAD_REQUEST, "Invalid JSON body")
            return

        url = str(payload.get("url", "")).strip()
        if not url.startswith(("http://", "https://")):
            self.send_error(HTTPStatus.BAD_REQUEST, "URL must start with http:// or https://")
            return

        try:
            html = fetch_text(url)
            css = safe_stylesheets(url, html)
            response = {
                "url": url,
                "html": html,
                "css": css,
                "js": "",
            }
            encoded = json.dumps(response).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
        except urllib.error.HTTPError as error:
            self.send_error(HTTPStatus.BAD_GATEWAY, f"Upstream HTTP error {error.code}")
        except urllib.error.URLError as error:
            self.send_error(HTTPStatus.BAD_GATEWAY, f"Fetch failed: {error.reason}")
        except Exception as error:
            self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR, f"Import failed: {error}")

    def log_message(self, format: str, *args) -> None:
        super().log_message(format, *args)


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), AppHandler)
    print(f"Serving HTML Builder on http://127.0.0.1:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
