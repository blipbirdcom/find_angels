import json
import re
import httpx
from bs4 import BeautifulSoup
from .config import DATASET_FILE, SITE_SCRAPE_TIMEOUT

CONTACT_PAGE_PATHS =["", "/contact", "/about", "/about-us", "/contact-us"]

EMAIL_REGEX = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
_ASSET_EXT_RE = re.compile(r"\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|woff|woff2|ttf|eot|map|json|xml|txt|pdf)$", re.IGNORECASE)
_JUNK_DOMAINS = {"example.com", "example.org", "sentry.io", "domain.com", "wixpress.com", "squarespace.com"}
SKIP_DOMAINS = {"twitter.com", "x.com", "linkedin.com", "instagram.com", "facebook.com", "youtube.com", "t.co", "bit.ly", "linktr.ee"}

def load_dataset(path: str = DATASET_FILE) -> list[dict]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def _should_skip_url(url: str) -> bool:
    return any(domain in url for domain in SKIP_DOMAINS)

def _is_valid_email(email: str) -> bool:
    if _ASSET_EXT_RE.search(email):
        return False
    local, _, domain = email.partition("@")
    if not local or not domain or "." not in domain:
        return False
    if domain.lower() in _JUNK_DOMAINS:
        return False
    if local.isdigit() or len(local) < 2:
        return False
    return True

def _decode_cloudflare_email(encoded: str) -> str:
    try:
        r = int(encoded[:2], 16)
        return "".join(chr(int(encoded[i:i+2], 16) ^ r) for i in range(2, len(encoded), 2))
    except Exception:
        return ""

def _extract_emails_from_html(html: str, soup: BeautifulSoup) -> list[str]:
    results = []
    
    deobfuscated = re.sub(r"\s*[\[\(]at[\]\)]\s*", "@", re.sub(r"\s*[\[\(]dot[\]\)]\s*", ".", html), flags=re.IGNORECASE)
    for email in EMAIL_REGEX.findall(deobfuscated):
        if _is_valid_email(email):
            results.append(email)

    for a_tag in soup.find_all("a", href=True):
        href = a_tag["href"]
        if href.lower().startswith("mailto:"):
            email = href[7:].split("?")[0].strip()
            if _is_valid_email(email):
                results.append(email)

    for el in soup.select("[data-cfemail]"):
        decoded = _decode_cloudflare_email(el["data-cfemail"])
        if _is_valid_email(decoded):
            results.append(decoded)

    return list(dict.fromkeys(results))

async def scrape_website_for_email(url: str) -> str | None:
    if not url or _should_skip_url(url):
        return None

    base = url.rstrip("/")
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    async with httpx.AsyncClient(timeout=SITE_SCRAPE_TIMEOUT, follow_redirects=True, headers=headers) as client:
        for path in CONTACT_PAGE_PATHS:
            target = base + path
            try:
                resp = await client.get(target)
                if resp.status_code not in (200, 403):
                    continue
                soup = BeautifulSoup(resp.text, "html.parser")
                emails = _extract_emails_from_html(resp.text, soup)
                if emails:
                    return emails[0]
            except Exception:
                continue

    return None