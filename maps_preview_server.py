"""
Local Web Server + Google Maps Hero Image Preview Proxy (Playwright Headless).
Chạy: python maps_preview_server.py
Hoạt động cả khi mở http://127.0.0.1:8765 lẫn khi mở trực tiếp index.html (CORS enabled).
"""
import json
import os
import queue
import re
import socket
import sys
import threading
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

PORT = 8765
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class MapsImageWorker(threading.Thread):
    def __init__(self):
        super().__init__(daemon=True)
        self.tasks = queue.Queue()

    def fetch(self, url: str, timeout: float = 12.0) -> str:
        done_evt = threading.Event()
        result_box = {"image": ""}
        self.tasks.put((url, result_box, done_evt))
        done_evt.wait(timeout=timeout)
        return result_box["image"]

    def run(self):
        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--no-sandbox",
                    "--disable-dev-shm-usage",
                ],
            )
            context = browser.new_context(
                viewport={"width": 1024, "height": 768},
                locale="vi-VN",
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
                ),
            )
            page = context.new_page()

            def route_handler(route):
                req_url = route.request.url
                rtype = route.request.resource_type
                if rtype in ("font", "media", "stylesheet") or "/maps/vt" in req_url:
                    route.abort()
                else:
                    route.continue_()

            page.route("**/*", route_handler)

            while True:
                url, result_box, done_evt = self.tasks.get()
                img_url = ""
                try:
                    page.goto(url, wait_until="domcontentloaded", timeout=10000)

                    # Đợi ảnh hero đầu tiên của địa điểm xuất hiện (tối đa ~4.5s)
                    hero_selector = (
                        'button[jsaction*="heroHeaderImage"] img, '
                        'button.aoRNLd img, '
                        'img[src*="googleusercontent.com/p/"], '
                        'img[src*="googleusercontent.com/gps-cs-s/"], '
                        'img[src*="lh5.googleusercontent.com"]'
                    )
                    try:
                        page.wait_for_selector(hero_selector, timeout=4500)
                    except Exception:
                        pass

                    img_url = page.evaluate(
                        """() => {
                            const junk = ['/ogw/', 'default-user', 'gstatic.com', '/maps/vt', 'vt/pb='];
                            const isValid = (src) => {
                                if (!src || !src.startsWith('http')) return false;
                                if (!src.includes('googleusercontent.com') && !src.includes('ggpht.com')) return false;
                                return !junk.some(k => src.includes(k));
                            };
                            const prioritySelectors = [
                                'button[jsaction*="heroHeaderImage"] img',
                                'button.aoRNLd img',
                                'div.ZKCDEc img',
                                'img[src*="googleusercontent.com/p/"]',
                                'img[src*="googleusercontent.com/gps-cs-s/"]'
                            ];
                            for (const sel of prioritySelectors) {
                                const els = document.querySelectorAll(sel);
                                for (const el of els) {
                                    if (isValid(el.src)) return el.src;
                                }
                            }
                            const allImgs = document.querySelectorAll('img');
                            for (const el of allImgs) {
                                const r = el.getBoundingClientRect();
                                if (isValid(el.src) && r.width >= 100 && r.height >= 60) return el.src;
                            }
                            return '';
                        }"""
                    ) or ""

                    if img_url and "googleusercontent.com" in img_url:
                        if "=" in img_url:
                            img_url = re.sub(r"=w\d+.*|=s\d+.*", "=w600-h400-k-no", img_url)
                        else:
                            img_url += "=w600-h400-k-no"
                except Exception:
                    img_url = ""
                finally:
                    result_box["image"] = img_url
                    done_evt.set()


worker = MapsImageWorker()
worker.start()


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        # Tắt log mặc định ra sys.stderr để chạy ổn định dưới pythonw.exe
        return

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/maps-preview":
            qs = urllib.parse.parse_qs(parsed.query)
            maps_url = (qs.get("url") or [""])[0]
            img_url = worker.fetch(maps_url) if maps_url else ""
            payload = json.dumps({"image": img_url}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        super().do_GET()


if __name__ == "__main__":
    # Tránh khởi chạy trùng nếu server đã chạy sẵn trên cổng 8765
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", PORT)) == 0:
            sys.exit(0)

    server = ThreadingHTTPServer(("127.0.0.1", PORT), PreviewHandler)
    print(f"Maps Preview Server dang chay tai: http://127.0.0.1:{PORT}")
    print("Nhan Ctrl+C de dung server.")
    server.serve_forever()
