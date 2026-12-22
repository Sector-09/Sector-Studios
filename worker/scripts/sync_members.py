#!/usr/bin/env python3
"""Synchronize explicitly published Eleventy member profiles into Cloudflare D1.

Only profiles with apiStatus: published in YAML front matter are imported.
Missing or any other value is treated as a draft. Profiles no longer published
are hidden in D1 rather than deleted, preserving their history and credits.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml

REPO_ROOT = Path(__file__).resolve().parents[2]
MEMBERS_DIR = REPO_ROOT / "src" / "members"
DEPARTMENTS_FILE = REPO_ROOT / "src" / "_data" / "departments.json"
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
FRONT_MATTER_RE = re.compile(r"\A---\s*\r?\n(.*?)\r?\n---(?:\r?\n|\Z)", re.S)
SLUG_LINE_RE = re.compile(r"(?m)^slug:\s*(.*?)\s*$")
PUBLISHED_LINE_RE = re.compile(r"(?m)^apiStatus:\s*['\"]?published['\"]?\s*(?:#.*)?$")


@dataclass
class Member:
    data: dict[str, Any]
    bio: str
    source_path: Path

    @property
    def slug(self) -> str:
        return str(self.data["slug"])


@dataclass
class SyncPlan:
    published: list[Member]
    skipped: list[str]
    statements: list[dict[str, Any]]


def split_front_matter(text: str, path: Path) -> tuple[str, str]:
    match = FRONT_MATTER_RE.match(text)
    if not match:
        raise ValueError(f"{path}: expected YAML front matter between --- lines")
    return match.group(1), text[match.end():].strip()


def extract_slug(front_matter: str) -> str | None:
    match = SLUG_LINE_RE.search(front_matter)
    if not match:
        return None
    # Lightweight extraction lets malformed, unpublished drafts be safely
    # skipped without parsing or rewriting their unfinished YAML.
    slug = match.group(1).split(" #", 1)[0].strip().strip("\"'`“”‘’")
    return slug if SLUG_RE.fullmatch(slug) else None


def text_value(data: dict[str, Any], key: str, *, required: bool = False) -> str:
    value = data.get(key, "")
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise ValueError(f"front matter field {key!r} must be text")
    value = value.strip()
    if required and not value:
        raise ValueError(f"front matter field {key!r} is required")
    return value


def statement(sql: str, params: list[Any] | None = None) -> dict[str, Any]:
    return {"sql": sql, "params": params or []}


def load_published_profiles(
    members_dir: Path = MEMBERS_DIR,
    departments_file: Path = DEPARTMENTS_FILE,
) -> tuple[list[Member], list[str]]:
    if not departments_file.exists():
        raise FileNotFoundError(f"Department source file not found: {departments_file}")

    departments_data = json.loads(departments_file.read_text(encoding="utf-8"))
    known_departments = {
        item["slug"] for item in departments_data
        if isinstance(item, dict) and isinstance(item.get("slug"), str)
    }

    published: list[Member] = []
    skipped: list[str] = []
    seen_slugs: set[str] = set()

    for path in sorted(members_dir.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        try:
            front_matter, body = split_front_matter(raw, path)
        except ValueError:
            # Non-profile Markdown files such as README.md are not imported.
            continue

        slug = extract_slug(front_matter)
        if not slug:
            continue

        # Fail closed: a profile must explicitly opt in to public API sync.
        if not PUBLISHED_LINE_RE.search(front_matter):
            skipped.append(slug)
            continue

        try:
            data = yaml.safe_load(front_matter) or {}
        except yaml.YAMLError as exc:
            raise ValueError(f"{path}: published profile has invalid YAML: {exc}") from exc

        if not isinstance(data, dict) or data.get("apiStatus") != "published":
            skipped.append(slug)
            continue

        parsed_slug = text_value(data, "slug", required=True)
        if not SLUG_RE.fullmatch(parsed_slug):
            raise ValueError(f"{path}: slug must be lowercase letters/numbers/hyphens")
        if parsed_slug != path.stem:
            raise ValueError(f"{path}: slug {parsed_slug!r} must match filename {path.stem!r}")
        if parsed_slug in seen_slugs:
            raise ValueError(f"{path}: duplicate published slug {parsed_slug!r}")
        seen_slugs.add(parsed_slug)

        # Enforce a real public name; other text fields may intentionally be blank.
        text_value(data, "name", required=True)
        for field_name in ("role", "description", "portrait", "portraitAlt", "location",
                           "website", "instagram", "vimeo"):
            text_value(data, field_name)

        for field_name in ("website", "instagram", "vimeo"):
            url = text_value(data, field_name)
            if url and not url.startswith("https://"):
                raise ValueError(f"{path}: {field_name} must be an https:// URL or blank")

        portrait = text_value(data, "portrait")
        if portrait and not portrait.startswith("/assets/"):
            raise ValueError(f"{path}: portrait must be a site-relative /assets/ path or blank")

        department_slugs = data.get("departmentSlugs", []) or []
        if not isinstance(department_slugs, list) or any(not isinstance(x, str) for x in department_slugs):
            raise ValueError(f"{path}: departmentSlugs must be a list of slugs")
        if len(set(department_slugs)) != len(department_slugs):
            raise ValueError(f"{path}: departmentSlugs contains duplicates")
        unknown = sorted(set(department_slugs) - known_departments)
        if unknown:
            raise ValueError(f"{path}: unknown department slugs: {', '.join(unknown)}")

        order = data.get("order", 999)
        if isinstance(order, bool) or not isinstance(order, int) or order < 0:
            raise ValueError(f"{path}: order must be a non-negative integer")

        credits = data.get("credits", []) or []
        if not isinstance(credits, list):
            raise ValueError(f"{path}: credits must be a list")
        for index, credit in enumerate(credits, start=1):
            if not isinstance(credit, dict):
                raise ValueError(f"{path}: credit #{index} must be a mapping")
            if not str(credit.get("project", "")).strip() or not str(credit.get("role", "")).strip():
                raise ValueError(f"{path}: credit #{index} needs project and role")
            year_value = credit.get("year")
            if year_value not in (None, ""):
                try:
                    year = int(year_value)
                except (TypeError, ValueError) as exc:
                    raise ValueError(f"{path}: credit #{index} year must be an integer") from exc
                if not 1888 <= year <= 2100:
                    raise ValueError(f"{path}: credit #{index} year must be between 1888 and 2100")
            for url_key in ("url", "project_url"):
                url = credit.get(url_key)
                if url and not str(url).startswith("https://"):
                    raise ValueError(f"{path}: credit #{index} {url_key} must be an https:// URL")

        data = dict(data)
        data["_validatedDepartments"] = department_slugs
        data["_validatedCredits"] = credits
        published.append(Member(data=data, bio=body, source_path=path))

    if not published:
        raise ValueError("No profiles are marked apiStatus: published; refusing to change D1")

    return published, skipped


def build_sync_plan(
    members_dir: Path = MEMBERS_DIR,
    departments_file: Path = DEPARTMENTS_FILE,
) -> SyncPlan:
    published, skipped = load_published_profiles(members_dir, departments_file)
    published_slugs = [member.slug for member in published]
    placeholders = ", ".join("?" for _ in published_slugs)

    statements: list[dict[str, Any]] = []
    # Only profiles previously imported by this GitHub sync are eligible for
    # automatic hiding. Manually managed D1 records are left untouched.
    statements.append(statement(
        f"""UPDATE members
            SET status = 'inactive', is_public = 0,
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE sync_source = 'github'
              AND is_public = 1
              AND slug NOT IN ({placeholders})""",
        published_slugs,
    ))

    for member in published:
        data = member.data
        member_id = f"member-{member.slug}"
        statements.append(statement(
            """INSERT INTO members (
                 id, slug, display_name, description, public_role, bio,
                 portrait_url, portrait_alt, location, website_url,
                 instagram_url, vimeo_url, status, is_public, sort_order,
                 sync_source
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?, 'github')
               ON CONFLICT(slug) DO UPDATE SET
                 display_name = excluded.display_name,
                 description = excluded.description,
                 public_role = excluded.public_role,
                 bio = excluded.bio,
                 portrait_url = excluded.portrait_url,
                 portrait_alt = excluded.portrait_alt,
                 location = excluded.location,
                 website_url = excluded.website_url,
                 instagram_url = excluded.instagram_url,
                 vimeo_url = excluded.vimeo_url,
                 status = 'active',
                 is_public = 1,
                 sort_order = excluded.sort_order,
                 sync_source = 'github',
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')""",
            [
                member_id, member.slug, text_value(data, "name", required=True),
                text_value(data, "description"), text_value(data, "role"), member.bio,
                text_value(data, "portrait") or "", text_value(data, "portraitAlt") or "",
                text_value(data, "location"), text_value(data, "website"),
                text_value(data, "instagram"), text_value(data, "vimeo"),
                str(data.get("order", 999)),
            ],
        ))
        statements.append(statement(
            "DELETE FROM member_departments WHERE member_id = ?", [member_id]
        ))
        statements.append(statement(
            "DELETE FROM member_credits WHERE member_id = ?", [member_id]
        ))

        for index, department_slug in enumerate(data["_validatedDepartments"], start=1):
            statements.append(statement(
                """INSERT INTO member_departments
                     (member_id, department_slug, department_role, sort_order)
                   VALUES (?, ?, ?, ?)""",
                [member_id, department_slug, "", str(index)],
            ))

        for index, credit in enumerate(data["_validatedCredits"], start=1):
            year_value = credit.get("year")
            year = "" if year_value in (None, "") else str(int(year_value))
            project = str(credit.get("project", "")).strip()
            role = str(credit.get("role", "")).strip()
            project_slug = str(credit.get("project_slug") or "")
            project_url = str(credit.get("url") or credit.get("project_url") or "")
            statements.append(statement(
                """INSERT INTO member_credits
                     (id, member_id, project_slug, project_title, credit_role,
                      project_year, project_url, sort_order, is_public)
                   VALUES (?, ?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), ?, 1)""",
                [f"{member_id}-credit-{index}", member_id, project_slug,
                 project, role, year, project_url, str(index)],
            ))

    return SyncPlan(published=published, skipped=skipped, statements=statements)


def apply_to_d1(statements: list[dict[str, Any]]) -> None:
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    account_id = os.environ.get("CLOUDFLARE_ACCOUNT_ID")
    database_id = os.environ.get("CLOUDFLARE_D1_DATABASE_ID")
    missing = [name for name, value in (
        ("CLOUDFLARE_API_TOKEN", token),
        ("CLOUDFLARE_ACCOUNT_ID", account_id),
        ("CLOUDFLARE_D1_DATABASE_ID", database_id),
    ) if not value]
    if missing:
        raise RuntimeError("Missing required environment settings: " + ", ".join(missing))

    url = (
        "https://api.cloudflare.com/client/v4/accounts/"
        f"{account_id}/d1/database/{database_id}/query"
    )
    payload = json.dumps({"batch": statements}).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:1200]
        raise RuntimeError(f"Cloudflare D1 API returned HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Could not reach Cloudflare D1 API: {exc.reason}") from exc

    if not result.get("success"):
        errors = result.get("errors") or result.get("messages") or []
        raise RuntimeError("Cloudflare D1 API reported failure: " + json.dumps(errors))
    statement_results = result.get("result") or []
    failed = [item for item in statement_results if item.get("success") is False]
    if failed:
        raise RuntimeError("One or more D1 batch statements failed: " + json.dumps(failed))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Apply the sync to production D1")
    parser.add_argument("--dry-run", action="store_true", help="Validate and preview without changing D1")
    args = parser.parse_args()

    try:
        plan = build_sync_plan()
        print(f"Published profiles: {len(plan.published)}")
        print(f"Draft/unfinished profiles skipped: {len(plan.skipped)}")
        if plan.skipped:
            print("Skipped slugs: " + ", ".join(plan.skipped))
        print(f"D1 statements prepared: {len(plan.statements)}")
        if args.dry_run or not args.apply:
            print("Dry run only. No database changes were made.")
            return 0
        apply_to_d1(plan.statements)
        print("Cloudflare D1 member synchronization completed successfully.")
        return 0
    except Exception as exc:  # Keep CI logs clear without exposing credentials.
        print(f"Member synchronization failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
