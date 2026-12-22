"""Check synthetic draft announcements on an isolated Linux desktop."""

import os
import re
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"
SESSION = """
set -eu
gsettings set org.gnome.desktop.interface toolkit-accessibility true
gsettings set org.gnome.Orca.Document:/org/gnome/orca/default/document/ say-all-on-load false
orca --debug-file "$HOME/speech.log" >"$HOME/orca.log" 2>&1 &
reader=$!
trap 'kill "$reader" 2>/dev/null || true; wait "$reader" || true' EXIT
sleep 4
kill -0 "$reader"
export ORCA_TEST_DISPLAY="$DISPLAY"
pnpm exec playwright test -c playwright.orca.config.ts --output="$HOME/results"
sleep 1
"""


def check_speech(log: str) -> None:
    lines = [line for line in log.splitlines() if "SPEECH OUTPUT:" in line]
    remaining = iter(lines)

    def require(phrase: str) -> str:
        for line in remaining:
            if phrase in line:
                return line
        raise SystemExit(f"Missing Orca output for {phrase}")

    for language, heading, edit, field, error, saved, finish in [
        (
            "English",
            "Uploads this review",
            "Edit draft",
            "Asset name",
            "Names cannot be blank",
            "Draft saved on this device",
            "Finish collection",
        ),
        (
            "Kiswahili",
            "Utumaji katika ukaguzi huu",
            "Hariri rasimu",
            "Jina la kifaa",
            "Majina hayawezi kuwa tupu",
            "Rasimu imehifadhiwa kwenye kifaa hiki",
            "Maliza ukusanyaji",
        ),
    ]:
        require(heading)
        require(edit)
        match = re.search(r"Pump · (BH-[123])", require("Pump · BH-"))
        if not match:
            raise SystemExit("Missing synthetic draft code")
        require(f"{edit} · {match[1]} · Team")
        for phrase in [field, error, field, error, field, finish, saved]:
            require(phrase)
        print(f"{language} draft announcements passed")


def main() -> None:
    chromium = os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
    if not chromium:
        raise SystemExit("Set CHROMIUM_PATH to the Chromium executable.")
    with TemporaryDirectory(prefix="majinexa-orca-") as folder:
        home = Path(folder)
        runtime = home / "run"
        runtime.mkdir(mode=0o700)
        env = {
            "PATH": os.environ["PATH"],
            "LANG": "C.UTF-8",
            "HOME": folder,
            "XDG_RUNTIME_DIR": str(runtime),
            "XDG_SESSION_TYPE": "x11",
            "GTK_MODULES": "gail:atk-bridge",
            "ACCESSIBILITY_ENABLED": "1",
            "PULSE_SERVER": f"unix:{folder}/noaudio",
            "CHROMIUM_PATH": chromium,
        }
        subprocess.run(
            ["xvfb-run", "-a", "dbus-run-session", "--", "bash", "-c", SESSION],
            env=env,
            cwd=FRONTEND,
            check=True,
        )
        check_speech((home / "speech.log").read_text(errors="replace"))


if __name__ == "__main__":
    main()
