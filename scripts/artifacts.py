#!/usr/bin/env python3
"""Archive validation and canonical business-data proof (standard library only)."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path, PurePosixPath
import sys
import tarfile

FILES = {"database.sql", "wp-content.tar.gz", "inventory.json"}
URLS = {"source": "https://source.sitemove.test:18443", "target": "https://target.sitemove.test:19443"}
LIMIT = 384 * 1024 * 1024  # only synthetic, small labs
MAX_MEMBERS = 30_000


def digest(path: Path) -> dict:
    if path.is_symlink() or not path.is_file() or not 0 < path.stat().st_size <= LIMIT:
        raise ValueError(f"Missing, empty or oversized artifact: {path.name}")
    sha = hashlib.sha256()
    with path.open("rb") as stream:
        while block := stream.read(1024 * 1024):
            sha.update(block)
    return {"size": path.stat().st_size, "sha256": sha.hexdigest()}


def validate_tar(path: Path) -> None:
    total = 0
    paths: set[PurePosixPath] = set()
    file_paths: set[PurePosixPath] = set()
    with tarfile.open(path, "r|gz") as archive:
        for i, member in enumerate(archive):
            entry = PurePosixPath(member.name)
            if (i >= MAX_MEMBERS or len(member.name) > 1024 or entry.is_absolute()
                    or not entry.parts or entry.parts[0] != "wp-content"
                    or ".." in entry.parts or "\\" in member.name
                    or entry in paths or (len(entry.parts) == 1 and not member.isdir())
                    or not (member.isdir() or member.isfile())):
                raise ValueError(f"Unsafe archive entry at position {i}")
            paths.add(entry)
            if member.isfile():
                file_paths.add(entry)
                total += member.size
                if member.size < 0 or total > LIMIT:
                    raise ValueError("Unpacked archive exceeds lab limit")
    if PurePosixPath("wp-content") not in paths:
        raise ValueError("Archive root missing")
    if any(any(parent in file_paths for parent in path.parents) for path in paths):
        raise ValueError("Cannot extract a file as an ancestor directory")


def make(path: Path, side: str) -> None:
    if side not in URLS:
        raise ValueError("Invalid snapshot origin")
    files = {f: digest(path / f) for f in sorted(FILES)}
    validate_tar(path / "wp-content.tar.gz")
    with (path / "manifest.json").open("x", encoding="utf-8") as out:
        json.dump({"format": 1, "origin": side, "url": URLS[side], "files": files}, out, indent=2)
        out.write("\n")


def verify(path: Path, side: str) -> dict:
    manifest_path = path / "manifest.json"
    if manifest_path.is_symlink() or manifest_path.stat().st_size > 8192:
        raise ValueError("Unsafe manifest")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if (manifest["format"] != 1 or manifest["origin"] != side or side not in URLS
            or manifest["url"] != URLS[side] or set(manifest["files"]) != FILES):
        raise ValueError("Unexpected manifest/source")
    for f in sorted(FILES):
        if digest(path / f) != manifest["files"][f]:
            raise ValueError(f"Integrity mismatch: {f}")
    validate_tar(path / "wp-content.tar.gz")
    return manifest


def compare(expected: Path, actual: Path) -> None:
    a, b = [json.loads(p.read_text(encoding="utf-8")) for p in (expected, actual)]
    if not isinstance(a, dict) or not isinstance(b, dict) or a != b:
        changed = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k)) if isinstance(a, dict) and isinstance(b, dict) else []
        if "posts" in changed and isinstance(a["posts"], list) and isinstance(b["posts"], list) and len(a["posts"]) == len(b["posts"]):
            for left, right in zip(a["posts"], b["posts"]):
                if isinstance(left, dict) and isinstance(right, dict) and left != right:
                    fields = sorted(k for k in set(left) | set(right) if left.get(k) != right.get(k))
                    index = left.get("id")
                    if isinstance(index, int):
                        changed.append(f"post #{index} ({', '.join(k for k in fields if k in {'id', 'type', 'status', 'slug', 'parent', 'author', 'title', 'content', 'guid', 'attached_file'})})")
        raise ValueError("Inventory mismatch: " + ", ".join(changed))
    print(f"PASS inventory: {len(a['posts'])} post/page/media records, {len(a['users'])} users, "
          f"{len(a['uploads'])} upload hashes; IDs, roles, GUIDs and serialized option match")


def main(argv: list[str]) -> int:
    if len(argv) != 4:
        print("Usage: artifacts.py make|verify <directory> <origin> | compare <expected> <actual>", file=sys.stderr)
        return 2
    mode, raw, extra = argv[1:]
    try:
        if mode == "make":
            make(Path(raw), extra)
        elif mode == "verify":
            verify(Path(raw), extra)
        elif mode == "compare":
            compare(Path(raw), Path(extra))
        else:
            raise ValueError("Unsupported operation")
    except (OSError, ValueError, KeyError, TypeError, tarfile.TarError, EOFError) as err:
        print(f"Rejected: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
