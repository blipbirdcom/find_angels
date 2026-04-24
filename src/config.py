import os
from dotenv import load_dotenv

load_dotenv()

DATASET_FILE = "dataset.json"
OUTPUT_JSON = "curated_investors_2.json"
DB_FILE = "investors.db"

MIN_FOLLOWERS = 500
MAX_FOLLOWING = 30000
MIN_STATUSES = 50
MAX_ACCOUNT_CREATION_YEAR = 2024

INVESTOR_BIO_KEYWORDS =[
    "angel", "investor", "venture", "vc ", " vc", "seed fund",
    "backing founders", "writing checks", "portfolio",
    "scout", "operator-investor", "fund", "investing",
    "pre-seed", "early stage", "early-stage",
]

SCAM_BIO_KEYWORDS =[
    "crypto signal", "forex signal", "binary option", "nft drop",
    "dm for promo", "follow back", "gain followers", "buy followers",
    "investment returns", "guaranteed profit", "100x", "pump",
    "airdrop", "giveaway bot", "onlyfans",
]

SITE_SCRAPE_TIMEOUT = 10
MAX_SITES_TO_SCRAPE = 100