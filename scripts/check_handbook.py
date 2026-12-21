"""Verify built handbook links under a version prefix without network access."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path("site")
PREFIX = "/en/latest/"


class Page(HTMLParser):
    def __init__(self, path: Path):
        super().__init__()
        self.ids: set[str] = set()
        self.links: set[str] = set()
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if anchor := attributes.get("id"):
            self.ids.add(anchor)
        if tag in {"img", "script"}:
            link = attributes.get("src")
        elif tag == "a" or (
            tag == "link" and attributes.get("rel") in {"stylesheet", "icon"}
        ):
            link = attributes.get("href")
        else:
            return
        if link:
            self.links.add(link)


def main():
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Build the handbook first with mkdocs build --strict")
    pages = {p: Page(p) for p in ROOT.rglob("index.html")}
    errors = []
    checked = 0
    for path, page in pages.items():
        base = PREFIX + path.relative_to(ROOT).as_posix()
        for link in sorted(page.links):
            url = urlsplit(urljoin(base, link))
            if url.scheme or url.netloc:
                continue
            checked += 1
            if not url.path.startswith(PREFIX):
                errors.append(f"{path} leaves the version directory via {link}")
                continue
            target = ROOT / unquote(url.path.removeprefix(PREFIX))
            if target.is_dir():
                target /= "index.html"
            if not target.is_file() or (
                url.fragment
                and target in pages
                and unquote(url.fragment) not in pages[target].ids
            ):
                errors.append(f"{path} has a broken link to {link}")
    if (ROOT / "assets/majinexa.svg").read_bytes() != Path(
        "frontend/public/majinexa.svg"
    ).read_bytes():
        errors.append("The handbook logo differs from the application logo")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Verified {checked} internal references across {len(pages)} pages")


if __name__ == "__main__":
    main()
