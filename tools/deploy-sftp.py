#!/usr/bin/env python3
"""Publishes dist/ on the web hosting over SFTP. Standard library only, with the system's sftp.

    SFTP_HOST=… SFTP_USER=… SFTP_PASSWORD=… SFTP_KNOWN_HOSTS="…" \\
        python3 tools/deploy-sftp.py dist www/kidebarrasse [--dry-run] [--first]

Order: the new files, then index.html, then the service worker, each once the ones before are there,
then the removal of the hashed files that the build no longer has. A visitor always gets a page whose
files exist, and a new service worker never stores the old page. Nothing else is removed.
"""

import argparse
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ENTRY = "index.html"
WORKER = "sw.js"
ASSETS = "assets/"


def hashed(path: str) -> bool:
    """Whether the name changes with the content: same name and size, same file."""
    return path.startswith(ASSETS) or re.fullmatch(r"workbox-\w+\.js", path) is not None


class Sftp:
    """Runs sftp once per list of commands. OVH accepts passwords only, asked for by a helper."""

    def __init__(self, folder: Path) -> None:
        self.target = f"{os.environ['SFTP_USER']}@{os.environ['SFTP_HOST']}"
        known_hosts = folder / "known_hosts"
        known_hosts.write_text(os.environ["SFTP_KNOWN_HOSTS"].strip() + "\n")
        helper = folder / "password"
        helper.write_text('#!/bin/sh\nprintf "%s\\n" "$SFTP_PASSWORD"\n')
        helper.chmod(0o700)
        self.env = {**os.environ, "SSH_ASKPASS": str(helper), "SSH_ASKPASS_REQUIRE": "force"}
        self.options = [
            "StrictHostKeyChecking=yes",
            f"UserKnownHostsFile={known_hosts}",
            "PreferredAuthentications=password,keyboard-interactive",
            "PubkeyAuthentication=no",
            "NumberOfPasswordPrompts=1",
            "ConnectTimeout=20",
        ]

    def run(self, commands: list[str]) -> str:
        # On stdin, not -b: batch mode turns password authentication off
        arguments = [part for option in self.options for part in ("-o", option)]
        done = subprocess.run(
            ["sftp", "-q", *arguments, self.target],
            input="\n".join([*commands, "bye"]) + "\n",
            env=self.env,
            capture_output=True,
            text=True,
            timeout=300,
            check=False,
        )
        if done.returncode != 0:
            sys.exit(f"sftp failed ({done.returncode}): {done.stderr.strip()}")
        return done.stdout

    def sizes(self, root: str, folders: set[str]) -> dict[str, int]:
        """Size of each file of these folders ("" is the root), by path from the root."""
        found: dict[str, int] = {}
        for folder in sorted(folders):
            # A "-" before a command: a folder that does not exist yet is not an error
            listing = self.run([f"-ls -lan {quote(f'{root}/{folder}')}"])
            for line in listing.splitlines():
                parts = re.match(r"-\S+\s+\S+\s+\S+\s+\S+\s+(\d+)\s+\S+\s+\S+\s+\S+\s+(.+)$", line)
                if parts:
                    found[folder + parts[2].rsplit("/", 1)[-1]] = int(parts[1])
        return found


def quote(path: str) -> str:
    return '"' + path.rstrip("/").replace('"', '\\"') + '"'


def plan(local: dict[str, int], remote: dict[str, int]) -> tuple[list[str], list[str]]:
    """Files to send, the page then the service worker last, and files to remove."""
    sent = [p for p in local if not (hashed(p) and remote.get(p) == local[p])]
    removed = [p for p in remote if hashed(p) and p not in local]
    return sorted(sent, key=lambda p: (p == WORKER, p == ENTRY, p)), sorted(removed)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("source", type=Path)
    parser.add_argument("target", help="folder on the server, from the home of the account")
    parser.add_argument("--dry-run", action="store_true", help="only say what would change")
    parser.add_argument("--first", action="store_true", help="the folder is still empty")
    options = parser.parse_args()

    files = [p for p in options.source.rglob("*") if p.is_file() and p.name != ".DS_Store"]
    local = {p.relative_to(options.source).as_posix(): p.stat().st_size for p in files}
    if not {ENTRY, WORKER} <= local.keys() or not any(p.startswith(ASSETS) for p in local):
        sys.exit(f"{options.source} is not a complete build")
    folders = {p.rpartition("/")[0] + "/" if "/" in p else "" for p in local}

    with tempfile.TemporaryDirectory() as temporary:
        sftp = Sftp(Path(temporary))
        remote = sftp.sizes(options.target, folders)
        if options.first and remote:
            sys.exit(f"{options.target} is not empty: run without --first. Nothing was changed.")
        if not options.first and ENTRY not in remote:
            sys.exit(f"No {ENTRY} in {options.target}: wrong folder? Nothing was changed.")
        sent, removed = plan(local, remote)
        for path in sent:
            print(f"send    {path} ({local[path]} bytes)")
        for path in removed:
            print(f"remove  {path}")
        print(f"{len(local) - len(sent)} files already there")
        if options.dry_run:
            print("Dry run: nothing was changed.")
            return

        def put(paths: list[str]) -> None:
            made = [f"-mkdir {quote(f'{options.target}/{f}')}" for f in sorted({"", *folders})]
            sftp.run(
                made
                + [
                    f"put {quote(str(options.source / p))} {quote(f'{options.target}/{p}')}"
                    for p in paths
                ]
            )
            # sftp goes on after a failed command: look at what is really there
            there = sftp.sizes(options.target, folders)
            wrong = [p for p in paths if there.get(p) != local[p]]
            if wrong:
                sys.exit(f"Not sent properly: {', '.join(wrong)}. Run the deployment again.")

        put([p for p in sent if p not in (ENTRY, WORKER)])
        put([ENTRY])
        put([WORKER])
        if removed:
            sftp.run([f"rm {quote(f'{options.target}/{p}')}" for p in removed])
        print(f"Published {len(sent)} files, removed {len(removed)}.")


if __name__ == "__main__":
    main()
