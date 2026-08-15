import socket
import subprocess
import sys
import time
from pathlib import Path


# ============================================================
# Paths
# ============================================================

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"

BACKEND_HOST = "127.0.0.1"
BACKEND_PORT = 8000

FRONTEND_HOST = "127.0.0.1"
FRONTEND_PORT = 5500


# ============================================================
# Utilities
# ============================================================

def port_open(host, port):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(0.5)

    try:
        return sock.connect_ex((host, port)) == 0
    finally:
        sock.close()


def wait_for_port(host, port, timeout=15):
    start = time.time()

    while time.time() - start < timeout:
        if port_open(host, port):
            return True

        time.sleep(0.5)

    return False


# ============================================================
# Backend
# ============================================================

def start_backend():
    print("[*] Starting backend...")

    if port_open(BACKEND_HOST, BACKEND_PORT):
        print("[OK] Backend is already running.")
        return None

    # Prefer backend/.venv if it exists
    venv_python = BACKEND / ".venv" / "Scripts" / "python.exe"

    if venv_python.exists():
        python = str(venv_python)
        print(f"[*] Using virtual environment: {python}")
    else:
        python = sys.executable
        print(f"[*] Using Python: {python}")

    backend_runner = BACKEND / "run.py"

    if not backend_runner.exists():
        print("[ERROR] Backend runner not found:")
        print(backend_runner)
        return None

    process = subprocess.Popen(
        [
            python,
            str(backend_runner),
        ],
        cwd=BACKEND,
        creationflags=subprocess.CREATE_NEW_CONSOLE,
    )

    print(f"[*] Backend PID: {process.pid}")

    if wait_for_port(BACKEND_HOST, BACKEND_PORT):
        print("[OK] Backend started.")
    else:
        print("[ERROR] Backend did not start.")

    return process


# ============================================================
# Frontend
# ============================================================

def start_frontend():
    print("[*] Starting frontend...")

    if port_open(FRONTEND_HOST, FRONTEND_PORT):
        print("[OK] Frontend is already running.")
        return None

    process = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "http.server",
            str(FRONTEND_PORT),
            "--bind",
            FRONTEND_HOST,
        ],
        cwd=FRONTEND,
        creationflags=subprocess.CREATE_NEW_CONSOLE,
    )

    print(f"[*] Frontend PID: {process.pid}")

    if wait_for_port(FRONTEND_HOST, FRONTEND_PORT):
        print("[OK] Frontend started.")
    else:
        print("[ERROR] Frontend did not start.")

    return process


# ============================================================
# Main
# ============================================================

def main():
    print()
    print("=" * 60)
    print("        MARKETPLACE PROJECT LAUNCHER")
    print("=" * 60)
    print()

    print(f"Project : {ROOT}")
    print(f"Backend : http://{BACKEND_HOST}:{BACKEND_PORT}")
    print(f"Frontend: http://{FRONTEND_HOST}:{FRONTEND_PORT}")
    print()

    # --------------------------------------------------------
    # Check folders
    # --------------------------------------------------------

    if not BACKEND.exists():
        print("[ERROR] Backend folder not found:")
        print(BACKEND)
        return

    if not FRONTEND.exists():
        print("[ERROR] Frontend folder not found:")
        print(FRONTEND)
        return

    # --------------------------------------------------------
    # PostgreSQL
    # --------------------------------------------------------

    print("[*] Checking PostgreSQL...")

    postgres_ports = [5434, 5432]
    postgres_found = False

    for port in postgres_ports:
        if port_open("127.0.0.1", port):
            print(f"[OK] PostgreSQL detected on port {port}")
            postgres_found = True

    if not postgres_found:
        print("[WARNING] PostgreSQL was not detected.")

    print()

    # --------------------------------------------------------
    # Backend
    # --------------------------------------------------------

    backend_process = start_backend()

    print()

    # --------------------------------------------------------
    # Frontend
    # --------------------------------------------------------

    frontend_process = start_frontend()

    print()

    # --------------------------------------------------------
    # Final
    # --------------------------------------------------------

    print("=" * 60)
    print("PROJECT STARTED")
    print("=" * 60)
    print()

    print(f"Backend : http://{BACKEND_HOST}:{BACKEND_PORT}")
    print(f"API     : http://{BACKEND_HOST}:{BACKEND_PORT}/api/v1")
    print(f"Frontend: http://{FRONTEND_HOST}:{FRONTEND_PORT}")
    print()

    print("Open this in your browser:")
    print()
    print(f"http://{FRONTEND_HOST}:{FRONTEND_PORT}")
    print()

    print("Backend and frontend have their own terminals.")
    print("Close those terminals to stop the servers.")
    print()


if __name__ == "__main__":
    main()