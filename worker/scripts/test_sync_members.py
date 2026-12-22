import json
import tempfile
import unittest
from pathlib import Path

from sync_members import build_sync_plan


class SyncMembersTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.members = self.root / "src" / "members"
        self.data = self.root / "src" / "_data"
        self.members.mkdir(parents=True)
        self.data.mkdir(parents=True)
        (self.data / "departments.json").write_text(
            json.dumps([{"slug": "direction"}, {"slug": "cinematography"}]),
            encoding="utf-8",
        )

    def tearDown(self):
        self.temp.cleanup()

    def write_profile(self, filename, contents):
        (self.members / filename).write_text(contents, encoding="utf-8")

    def test_published_profile_is_included_and_malformed_draft_is_skipped(self):
        self.write_profile("jordan-blake.md", """---
slug: "jordan-blake"
apiStatus: published
name: "Jordan Blake"
role: "Director"
description: "Public description"
order: 1
departmentSlugs:
  - direction
  - cinematography
credits: []
---
Biography text.
""")
        self.write_profile("myavasquez.md", """---
slug: “myavasquez"
name: "Mya Vasquez
---
unfinished placeholder
""")

        plan = build_sync_plan(self.members, self.data / "departments.json")

        self.assertEqual([member.slug for member in plan.published], ["jordan-blake"])
        self.assertEqual(plan.skipped, ["myavasquez"])
        self.assertEqual(len(plan.statements), 6)
        self.assertIn("member-jordan-blake", plan.statements[1]["params"])
        self.assertIn("sync_source = 'github'", plan.statements[0]["sql"])
        self.assertIn("sync_source", plan.statements[1]["sql"])

    def test_unknown_department_fails_closed(self):
        self.write_profile("jordan-blake.md", """---
slug: "jordan-blake"
apiStatus: published
name: "Jordan Blake"
departmentSlugs:
  - not-a-real-department
---
Biography.
""")
        with self.assertRaisesRegex(ValueError, "unknown department slugs"):
            build_sync_plan(self.members, self.data / "departments.json")

    def test_no_published_profiles_refuses_to_sync(self):
        self.write_profile("mya.md", """---
slug: "mya-vasquez"
name: "Mya Vasquez"
---
Draft.
""")
        with self.assertRaisesRegex(ValueError, "No profiles are marked"):
            build_sync_plan(self.members, self.data / "departments.json")


if __name__ == "__main__":
    unittest.main()
