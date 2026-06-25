from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.request import urlopen
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parent


def ok(message):
    print(f"[OK] {message}")


def fail(message):
    print(f"[FAIL] {message}")
    return False


def check_files():
    required = ["index.html", "styles.css", "app.js", "start_windows.bat"]
    good = True
    for name in required:
        path = ROOT / name
        if path.exists():
            ok(f"Found {name}")
        else:
            good = fail(f"Missing {name}") and good
    return good


def check_javascript():
    node = shutil.which("node")
    if not node:
        print("[SKIP] Node.js was not found, skipping JavaScript syntax check.")
        return True

    result = subprocess.run(
        [node, "--check", str(ROOT / "app.js")],
        capture_output=True,
        text=True,
    )
    if result.returncode == 0:
        ok("app.js syntax check passed")
        return True

    print(result.stdout)
    print(result.stderr)
    return fail("app.js syntax check failed")


def check_http_resources():
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, format, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()

    good = True
    try:
        for path, content_type in [
            ("/", "text/html"),
            ("/styles.css", "text/css"),
            ("/app.js", "text/javascript"),
        ]:
            with urlopen(f"http://127.0.0.1:{port}{path}", timeout=5) as response:
                actual_type = response.headers.get_content_type()
                if response.status == 200 and actual_type == content_type:
                    ok(f"{path} returns 200 {actual_type}")
                else:
                    good = fail(f"{path} returned {response.status} {actual_type}") and good
    except Exception as exc:
        good = fail(f"HTTP resource check failed: {exc}") and good
    finally:
        server.shutdown()
        server.server_close()
    return good


def main():
    print("DailyPulse Web Preview Verification")
    print("=" * 42)
    good = check_files()
    good = check_javascript() and good
    good = check_http_resources() and good
    print("=" * 42)
    print(f"Direct preview file: {ROOT / 'index.html'}")
    if good:
        print("Verification passed. Double-click start_windows.bat or index.html.")
        return 0
    print("Verification failed. Please send the output above.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
