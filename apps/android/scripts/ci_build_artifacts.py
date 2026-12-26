#!/usr/bin/env python3
"""CI helper: run Gradle unit tests (optional) + prod APK/AAB builds.

Environment
-----------
  ANDROID_HOME / ANDROID_SDK_ROOT  — required for Gradle Android plugin
  CQ_UPLOAD_KEYSTORE_BASE64       — optional base64 of upload .jks/.keystore
  CQ_UPLOAD_STORE_PASSWORD        — required if keystore present
  CQ_UPLOAD_KEY_ALIAS             — required if keystore present
  CQ_UPLOAD_KEY_PASSWORD          — required if keystore present
  CQ_SKIP_TESTS                   — set to 1 to skip unit tests
  CQ_SKIP_DEBUG_APK               — set to 1 to skip assembleProdDebug
  CQ_SKIP_RELEASE_APK             — set to 1 to skip assembleProdRelease
  CQ_SKIP_AAB                     — set to 1 to skip bundleProdRelease

Usage (from apps/android):
  python3 scripts/ci_build_artifacts.py
  python3 scripts/ci_build_artifacts.py --skip-tests
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path


def log(msg: str) -> None:
    print(f"[ci_build] {msg}", flush=True)


def run(cmd: list[str], cwd: Path, env: dict[str, str]) -> None:
    log("$ " + " ".join(cmd))
    subprocess.run(cmd, cwd=str(cwd), env=env, check=True)


def truthy(name: str) -> bool:
    return os.environ.get(name, "").strip().lower() in {"1", "true", "yes", "on"}


def decode_keystore(tmp_dir: Path) -> Path | None:
    b64 = os.environ.get("CQ_UPLOAD_KEYSTORE_BASE64", "").strip()
    if not b64:
        log("No CQ_UPLOAD_KEYSTORE_BASE64 — release builds will be unsigned")
        return None
    raw = base64.b64decode(b64)
    path = tmp_dir / "cq-upload.jks"
    path.write_bytes(raw)
    log(f"Decoded upload keystore → {path} ({len(raw)} bytes)")
    return path


def require_signing_env() -> None:
    missing = [
        k
        for k in (
            "CQ_UPLOAD_STORE_PASSWORD",
            "CQ_UPLOAD_KEY_ALIAS",
            "CQ_UPLOAD_KEY_PASSWORD",
        )
        if not os.environ.get(k, "").strip()
    ]
    if missing:
        raise SystemExit(
            "Keystore provided but missing env: " + ", ".join(missing)
        )


def collect_outputs(android_root: Path) -> dict[str, list[str]]:
    app = android_root / "app" / "build" / "outputs"
    patterns = {
        "prod_debug_apk": app / "apk" / "prod" / "debug",
        "prod_release_apk": app / "apk" / "prod" / "release",
        "prod_release_aab": app / "bundle" / "prodRelease",
    }
    found: dict[str, list[str]] = {}
    for key, folder in patterns.items():
        files: list[str] = []
        if folder.is_dir():
            for p in sorted(folder.rglob("*")):
                if p.suffix.lower() in {".apk", ".aab"} and p.is_file():
                    files.append(str(p.relative_to(android_root)))
        found[key] = files
        log(f"{key}: {files or '(none)'}")
    return found


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--skip-tests",
        action="store_true",
        help="Skip :app:testProdDebugUnitTest",
    )
    parser.add_argument(
        "--android-root",
        type=Path,
        default=None,
        help="Path to apps/android (default: parent of scripts/)",
    )
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    android_root = (args.android_root or script_dir.parent).resolve()
    if not (android_root / "gradlew").exists():
        raise SystemExit(f"gradlew not found under {android_root}")

    env = os.environ.copy()
    env.setdefault("ANDROID_HOME", env.get("ANDROID_SDK_ROOT", ""))
    if not env.get("ANDROID_HOME"):
        raise SystemExit("ANDROID_HOME / ANDROID_SDK_ROOT is not set")

    # local.properties for the Android Gradle Plugin
    local_props = android_root / "local.properties"
    local_props.write_text(f"sdk.dir={env['ANDROID_HOME']}\n", encoding="utf-8")
    log(f"Wrote {local_props}")

    gradlew = str(android_root / "gradlew")
    os.chmod(gradlew, 0o755)

    with tempfile.TemporaryDirectory(prefix="cq-ks-") as td:
        tmp = Path(td)
        ks = decode_keystore(tmp)
        if ks is not None:
            require_signing_env()
            env["CQ_UPLOAD_STORE_FILE"] = str(ks)
            log("Release signing env configured")

        tasks: list[str] = []
        skip_tests = args.skip_tests or truthy("CQ_SKIP_TESTS")
        if not skip_tests:
            tasks.append(":app:testProdDebugUnitTest")
        if not truthy("CQ_SKIP_DEBUG_APK"):
            tasks.append(":app:assembleProdDebug")
        if not truthy("CQ_SKIP_RELEASE_APK"):
            tasks.append(":app:assembleProdRelease")
        if not truthy("CQ_SKIP_AAB"):
            tasks.append(":app:bundleProdRelease")

        if not tasks:
            raise SystemExit("Nothing to build (all targets skipped)")

        run(
            [gradlew, *tasks, "--no-daemon", "--stacktrace"],
            cwd=android_root,
            env=env,
        )

    outputs = collect_outputs(android_root)
    manifest_path = android_root / "build" / "ci-artifacts.json"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest = {
        "signed_release": bool(os.environ.get("CQ_UPLOAD_KEYSTORE_BASE64", "").strip()),
        "outputs": outputs,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    log(f"Manifest → {manifest_path}")

    # Fail if required artifacts missing
    if not truthy("CQ_SKIP_DEBUG_APK") and not outputs["prod_debug_apk"]:
        raise SystemExit("Missing prod debug APK")
    if not truthy("CQ_SKIP_RELEASE_APK") and not outputs["prod_release_apk"]:
        raise SystemExit("Missing prod release APK")
    if not truthy("CQ_SKIP_AAB") and not outputs["prod_release_aab"]:
        raise SystemExit("Missing prod release AAB")

    log("OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
