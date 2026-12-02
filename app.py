
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from urllib.request import urlopen
from urllib.error import URLError

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
URL = "http://127.0.0.1:8000"

def ollama_running():
    try:
        urlopen("http://127.0.0.1:11434/api/tags", timeout=2)
        return True
    except URLError:
        return False

def main():
    print("Starting Indian Legal Assistant...")

    if not ollama_running():
        print("Starting Ollama...")
        subprocess.Popen(
            ["ollama", "serve"],
            creationflags=subprocess.CREATE_NEW_CONSOLE
        )
        time.sleep(5)

    print("Starting FastAPI...")

    process = subprocess.Popen(
        [
            sys.executable, "-m", "uvicorn",
            "app.main:app",
            "--host", "127.0.0.1",
            "--port", "8000"
        ],
        cwd=BACKEND
    )

    for _ in range(30):
        try:
            urlopen(URL, timeout=2)
            break
        except URLError:
            if process.poll() is not None:
                print("Backend failed to start.")
                return
            time.sleep(1)

    webbrowser.open(URL)
    print("Legal Assistant is running!")
    print("Press CTRL+C to stop.")

    try:
        process.wait()
    except KeyboardInterrupt:
        process.terminate()
        process.wait()

if __name__ == "__main__":
    main()
