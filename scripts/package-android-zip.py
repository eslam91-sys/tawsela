#!/usr/bin/env python3
"""Packages Tawseela's synced Capacitor Android project and APK build configs into a ZIP archive."""
import os
import sys
import zipfile


EXCLUDED_DIR_NAMES = {
    '.gradle',
    'build',
    '.idea',
    'node_modules',
    '.cxx',
}


def add_path_to_zip(zf: zipfile.ZipFile, root_dir: str, rel_path: str) -> None:
    real_root = os.path.realpath(root_dir)
    full_path = os.path.join(real_root, rel_path)
    if not os.path.exists(full_path) or os.path.islink(full_path):
        return
    real_target = os.path.realpath(full_path)
    if real_target != real_root and not real_target.startswith(real_root + os.sep):
        return
    if os.path.isfile(real_target):
        zf.write(real_target, arcname=rel_path)
        return
    for current_root, dirnames, filenames in os.walk(real_target, followlinks=False):
        dirnames[:] = [
            d for d in dirnames
            if d not in EXCLUDED_DIR_NAMES and not os.path.islink(os.path.join(current_root, d))
        ]
        for filename in filenames:
            abs_file = os.path.join(current_root, filename)
            if os.path.islink(abs_file):
                continue
            real_file = os.path.realpath(abs_file)
            if not real_file.startswith(real_root + os.sep):
                continue
            arcname = os.path.relpath(real_file, real_root).replace(os.sep, '/')
            zf.write(real_file, arcname=arcname)


def main() -> int:
    if len(sys.argv) < 3:
        sys.stderr.write('Usage: package-android-zip.py <project_root> <output_zip>\n')
        return 1

    project_root = os.path.abspath(sys.argv[1])
    output_zip = os.path.abspath(sys.argv[2])
    os.makedirs(os.path.dirname(output_zip), exist_ok=True)

    include_targets = [
        'android',
        'capacitor.config.json',
        'ANDROID_APK_GUIDE.md',
        'build-apk.sh',
        '.github/workflows/build-android-apk.yml',
    ]

    tmp_zip = f'{output_zip}.tmp'
    with zipfile.ZipFile(
        tmp_zip,
        'w',
        compression=zipfile.ZIP_DEFLATED,
        compresslevel=6,
        allowZip64=False,
    ) as zf:
        for target in include_targets:
            add_path_to_zip(zf, project_root, target)

    os.replace(tmp_zip, output_zip)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
