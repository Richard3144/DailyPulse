from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import os
import socket
import webbrowser


class QuietHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
    }

    def log_message(self, format, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description="Run DailyPulse web preview.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", default=8000, type=int)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    handler = lambda *handler_args, **handler_kwargs: QuietHandler(
        *handler_args,
        directory=str(root),
        **handler_kwargs,
    )
    server = create_server(args.host, args.port, handler)
    actual_port = server.server_address[1]
    url = f"http://{args.host}:{actual_port}/"

    print("=" * 58, flush=True)
    print(f"DailyPulse Web Preview is running at {url}", flush=True)
    if args.host in {"0.0.0.0", "::"}:
        print(f"iPhone on the same Wi-Fi: http://{get_lan_ip()}:{actual_port}/", flush=True)
    print("If the browser does not open automatically, copy this URL into Chrome/Edge.", flush=True)
    print("Press Ctrl+C to stop.", flush=True)
    print("=" * 58, flush=True)
    if not args.no_open:
        open_browser(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


def create_server(host, preferred_port, handler):
    for port in [preferred_port, 8001, 8002, 8003, 8010, 0]:
        try:
            return ThreadingHTTPServer((host, port), handler)
        except OSError:
            continue
    raise OSError("No available local port found.")


def open_browser(url):
    if os.name == "nt":
        try:
            os.startfile(url)
            return
        except OSError:
            pass

    webbrowser.open_new_tab(url)


def get_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("8.8.8.8", 80))
            return probe.getsockname()[0]
    except OSError:
        return "your-computer-ip"


if __name__ == "__main__":
    main()
