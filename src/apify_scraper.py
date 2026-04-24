import os
import pandas as pd
from apify_client import ApifyClient

API_KEY = os.getenv("APIFY_TOKEN")
client = ApifyClient(API_KEY)

search_query = '("angel investor" OR "seed round") ("check size" OR "pitch deck" OR "DM me") -crypto -nft -web3'

run_input = {
    "source_mode": "search",
    "search_query": search_query,
    "max_items": 10000,
    "search_sort": "Latest"
}

try:
    print(f"Executing search with max 10000 items...\nQuery: {search_query}")
    run = client.actor("altimis/scweet").call(run_input=run_input)
    
    investors =[]
    seen_handles = set()

    for item in client.dataset(run["defaultDatasetId"]).iterate_items():
        user_info = item.get('user', item.get('author', {}))
        
        handle = (
            user_info.get('screen_name') or 
            user_info.get('userName') or 
            item.get('username') or 
            item.get('UserScreenName')
        )
        
        if not handle or handle in seen_handles:
            continue
            
        seen_handles.add(handle)
        
        investor_data = {
            'Name': user_info.get('name', item.get('UserName', '')),
            'Twitter_Handle': handle,
            'Bio': user_info.get('description', item.get('Description', '')),
            'Followers': user_info.get('followers_count', item.get('Followers', 0)),
            'Profile_URL': f"https://x.com/{handle}",
            'External_Link': user_info.get('url', ''),
            'Found_Via_Tweet': item.get('full_text', item.get('Text', '')).replace('\n', ' ')
        }
        investors.append(investor_data)

    if investors:
        df = pd.DataFrame(investors).fillna('')
        df = df.sort_values(by='Followers', ascending=False)
        df.to_csv("potential_angel_investors.csv", index=False)
        print(f"Success! Saved {len(investors)} unique investors to potential_angel_investors.csv")
    else:
        print("No investors found.")

except Exception as e:
    print(f"An error occurred: {e}")