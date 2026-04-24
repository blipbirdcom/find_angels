import json
import sqlite3
from pathlib import Path
from .config import OUTPUT_JSON, DB_FILE

def init_db():
    with sqlite3.connect(DB_FILE) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS investors (
                handle TEXT PRIMARY KEY,
                name TEXT,
                bio TEXT,
                followers_count INTEGER,
                profile_url TEXT,
                final_email TEXT
            )
        """)

def get_all_from_db():
    with sqlite3.connect(DB_FILE) as conn:
        conn.row_factory = sqlite3.Row
        return[dict(row) for row in conn.execute("SELECT * FROM investors ORDER BY followers_count DESC").fetchall()]

def save_results(investors: list[dict]) -> None:
    if not investors:
        return
    
    path = Path(OUTPUT_JSON)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(investors, f, indent=2, ensure_ascii=False)
        
    with sqlite3.connect(DB_FILE) as conn:
        for inv in investors:
            conn.execute("""
                INSERT INTO investors (handle, name, bio, followers_count, profile_url, final_email)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(handle) DO UPDATE SET
                    name=excluded.name,
                    bio=excluded.bio,
                    followers_count=excluded.followers_count,
                    profile_url=excluded.profile_url,
                    final_email=COALESCE(NULLIF(excluded.final_email, ''), investors.final_email)
            """, (
                inv.get("handle", ""),
                inv.get("name", ""),
                inv.get("bio", ""),
                inv.get("followers_count", 0),
                inv.get("profile_url", ""),
                inv.get("final_email", "")
            ))