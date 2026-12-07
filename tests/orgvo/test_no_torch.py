import subprocess
import sys

APP_MODULES = (
    "orgvo.api",
    "orgvo.worker",
    "orgvo.mcp_server",
    "orgvo.slack.bot",
    "orgvo.connectors.folder",
    "orgvo.cli",
)


def test_app_modules_do_not_import_torch():
    out = subprocess.run(
        [sys.executable, "-X", "importtime", "-c", "import " + ", ".join(APP_MODULES)],
        capture_output=True,
        text=True,
        check=True,
    )
    imported = {line.rsplit("|", 1)[-1].strip() for line in out.stderr.splitlines() if "|" in line}
    top = {name.split(".")[0] for name in imported}
    assert "torch" not in top
    assert "sentence_transformers" not in top
