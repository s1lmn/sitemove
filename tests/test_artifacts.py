from io import BytesIO
from pathlib import Path
import tempfile
import tarfile
import unittest

from scripts import artifacts


class ArtifactTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "database.sql").write_bytes(b"CREATE TABLE demo (id int);\n")
        (self.root / "inventory.json").write_text('{"posts":[],"users":[],"uploads":[]}', encoding="utf-8")
        self.tar = self.root / "wp-content.tar.gz"
        self.archive("wp-content/receipt.txt")

    def archive(self, name, kind=tarfile.REGTYPE, link="", duplicate=False):
        with tarfile.open(self.tar, "w:gz") as tg:
            root = tarfile.TarInfo("wp-content")
            root.type = tarfile.DIRTYPE
            tg.addfile(root)
            ent = tarfile.TarInfo(name)
            ent.type, ent.linkname = kind, link
            ent.size = 3 if kind == tarfile.REGTYPE else 0
            tg.addfile(ent, BytesIO(b"abc"))
            if duplicate:
                tg.addfile(ent, BytesIO(b"abc"))

    def test_roundtrip(self):
        artifacts.make(self.root, "source")
        snapshot = artifacts.verify(self.root, "source")
        self.assertEqual(len(snapshot["files"]["database.sql"]["sha256"]), 64)

    def test_changed_sql_rejected(self):
        artifacts.make(self.root, "source")
        (self.root / "database.sql").write_bytes(b"modified")
        with self.assertRaisesRegex(ValueError, "Integrity mismatch"):
            artifacts.verify(self.root, "source")

    def test_mismatched_environment_rejected(self):
        artifacts.make(self.root, "source")
        with self.assertRaisesRegex(ValueError, "Unexpected manifest"):
            artifacts.verify(self.root, "target")

    def test_tar_traversal_rejected(self):
        for name in ("../escape", "/wp-content/escape", "wp-content/sub/../../out", r"wp-content/..\outside"):
            with self.subTest(name=name):
                self.archive(name)
                with self.assertRaisesRegex(ValueError, "Unsafe archive"):
                    artifacts.validate_tar(self.tar)

    def test_link_and_special_file_rejected(self):
        for typ in (tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.CHRTYPE, tarfile.FIFOTYPE):
            with self.subTest(kind=typ):
                self.archive("wp-content/file", typ, "../other")
                with self.assertRaisesRegex(ValueError, "Unsafe archive"):
                    artifacts.validate_tar(self.tar)

    def test_duplicate_rejected(self):
        self.archive("wp-content/test", duplicate=True)
        with self.assertRaisesRegex(ValueError, "Unsafe archive"):
            artifacts.validate_tar(self.tar)

    def test_manifest_symlink_rejected(self):
        artifacts.make(self.root, "source")
        manifest = self.root / "manifest.json"
        moved = self.root / "manifest.real.json"
        manifest.rename(moved)
        manifest.symlink_to(moved)
        with self.assertRaisesRegex(ValueError, "Unsafe manifest"):
            artifacts.verify(self.root, "source")

    def test_inventory_mismatch_rejected(self):
        a = self.root / "inventory.json"
        b = self.root / "actual.json"
        b.write_text('{"posts":[{"id":123}],"users":[],"uploads":[]}', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Inventory mismatch: posts"):
            artifacts.compare(a, b)
