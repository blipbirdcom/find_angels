import re
from datetime import datetime
from .config import (
    MIN_FOLLOWERS, MAX_FOLLOWING, MIN_STATUSES,
    MAX_ACCOUNT_CREATION_YEAR, INVESTOR_BIO_KEYWORDS, SCAM_BIO_KEYWORDS
)

EMAIL_REGEX_BIO = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")

def extract_email(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"\s*[\[\(]at[\]\)]\s*", "@", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*[\[\(]dot[\]\)]\s*", ".", text, flags=re.IGNORECASE)
    match = EMAIL_REGEX_BIO.search(text)
    return match.group(0) if match else ""

def get_profile_website(user: dict) -> str:
    url = user.get("url")
    if url:
        return url
    entities = user.get("entities", {})
    url_info = entities.get("url", {}).get("urls",[])
    if url_info:
        return url_info[0].get("expanded_url", "")
    return ""

def is_legit_investor(record: dict) -> tuple[bool, str]:
    user = record.get("user", {})
    if user.get("followers_count", 0) < MIN_FOLLOWERS:
        return False, "Too few followers"
    if user.get("friends_count", 0) > MAX_FOLLOWING:
        return False, "Following too many"
    if user.get("statuses_count", 0) < MIN_STATUSES:
        return False, "Too few statuses"
    
    created_at = user.get("created_at", "")
    if created_at:
        try:
            year = datetime.strptime(created_at, "%a %b %d %H:%M:%S %z %Y").year
            if year > MAX_ACCOUNT_CREATION_YEAR:
                return False, "Account too new"
        except Exception:
            pass

    bio = (user.get("description", "") or "").lower()
    if any(scam in bio for scam in SCAM_BIO_KEYWORDS):
        return False, "Scam keyword in bio"
    
    if not any(inv in bio for inv in INVESTOR_BIO_KEYWORDS):
        return False, "No investor keyword in bio"
        
    return True, ""