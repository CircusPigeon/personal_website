"""Keep every ?v= cache-buster in the site's hand-written pages in step with
the file it points at.

A page only fetches a fresh copy of assets/style.css (or any other asset) when
the ?v= on its link changes. Bumping those numbers by hand across every page
was easy to get wrong -- publications.html sat on v=20 long after the others
moved on -- so this sets each one to the first eight hex digits of the git
blob id of the file it names. The same content always gives the same version,
so running it again changes nothing.

    python .githooks/sync_versions.py        by hand, from the working tree
    git config core.hooksPath .githooks      once per clone, to run it on
                                             every commit (see pre-commit)

knights.html, bishops.html and 404.html are skipped: publish_game.py in the
Knights repo writes those pages and sets their versions itself.
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GENERATED = {"knights.html", "bishops.html", "404.html"}

# href="assets/style.css?v=97"   src="/projects/x/main.js?v=3"
# content="https://ethan-mader.com/assets/images/card.png?v=53"
REF = re.compile(r'((?:href|src|poster|content)=")'
                 r'((?:https://ethan-mader\.com)?/?)'
                 r'([^"?#]+)\?v=([^"&#]*)')


def git(*args):
    run = subprocess.run(("git",) + args, cwd=ROOT,
                         capture_output=True, text=True)
    return run.returncode, run.stdout.strip()


def version_of(path, staged):
    """First eight hex digits of the file's blob id, or None when the link
    does not name a file in this repo (an outside URL, say). With staged=True
    the index copy is used, so a commit's pages carry the version of the
    assets that same commit contains."""
    if not os.path.isfile(os.path.join(ROOT, path)):
        return None
    if staged:
        code, out = git("rev-parse", "--verify", "--quiet", ":" + path)
        if code == 0 and out:
            return out[:8]
    code, out = git("hash-object", "--", path)
    return out[:8] if code == 0 and out else None


def sync(page, staged):
    """Rewrite one page's versions in place; return (asset, old, new) for
    each one that changed."""
    full = os.path.join(ROOT, page)
    with open(full, encoding="utf-8", newline="") as f:
        text = f.read()
    changes = []

    def swap(m):
        version = version_of(m.group(3), staged)
        if version is None or version == m.group(4):
            return m.group(0)
        changes.append((m.group(3), m.group(4), version))
        return m.group(1) + m.group(2) + m.group(3) + "?v=" + version

    new_text = REF.sub(swap, text)
    if changes:
        with open(full, "w", encoding="utf-8", newline="") as f:
            f.write(new_text)
    return changes


def main():
    hook = "--hook" in sys.argv[1:]
    pages = sorted(p for p in os.listdir(ROOT)
                   if p.endswith(".html") and p not in GENERATED)
    blocked = []
    for page in pages:
        tracked = git("ls-files", "--error-unmatch", "--", page)[0] == 0
        if hook and not tracked:
            continue            # not part of any commit yet; leave it be
        # Checked before rewriting: a page with unstaged edits of its own is
        # not the hook's to stage, since adding it would sweep those edits in.
        clean = git("diff", "--quiet", "--", page)[0] == 0
        changes = sync(page, staged=hook)
        for asset, old, new in changes:
            print("%s: %s v=%s -> v=%s" % (page, asset, old, new))
        if hook and changes:
            if clean:
                git("add", "--", page)
            else:
                blocked.append(page)
    if blocked:
        print("\npre-commit: updated ?v= in %s, which also %s unstaged edits. "
              "Review, stage, and commit again."
              % (", ".join(blocked), "has" if len(blocked) == 1 else "have"))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
