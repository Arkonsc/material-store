import socket
import subprocess
import sys
import time
import webbrowser
from urllib.request import urlopen
from pathlib import Path

root = Path(__file__).resolve().parent
node = root / "tmp/runtime/node_modules/node/bin/node.exe"
children = []


def listening(port):
    with socket.socket() as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", port)) == 0


def start(port, command, folder):
    if listening(port):
        raise RuntimeError(f"Порт {port} занят. Закройте ранее запущенный сервер и повторите запуск.")
    process = subprocess.Popen(command, cwd=folder)
    children.append(process)
    for _ in range(120):
        if process.poll() is not None:
            break
        if listening(port):
            return
        time.sleep(0.25)
    raise RuntimeError(f"Не удалось запустить сервис на порту {port}.")


if __name__ == "__main__":
    if listening(3000) and listening(8000):
        try:
            with urlopen("http://127.0.0.1:3000", timeout=5) as response:
                if b"<title>Material Store</title>" in response.read(256000):
                    print("Склад уже открыт на http://127.0.0.1:3000")
                    if "--no-browser" not in sys.argv:
                        webbrowser.open("http://127.0.0.1:3000")
                    sys.exit(0)
        except OSError:
            pass
    subprocess.run([sys.executable, root / "setup.py"], check=True)
    try:
        start(8000, [sys.executable, "server.py"], root / "mcp-server")
        start(3000, [node if node.exists() else "node", "node_modules/next/dist/bin/next",
                     "dev", "--hostname", "127.0.0.1"], root / "web")
        print("Склад открыт на http://127.0.0.1:3000. Для остановки нажмите Ctrl+C.")
        if "--no-browser" not in sys.argv:
            webbrowser.open("http://127.0.0.1:3000")
        while children and all(p.poll() is None for p in children):
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        for process in reversed(children):
            if process.poll() is None:
                process.terminate()
