import asyncio
from rich.console import Console
from rich.table import Table

from .config import DATASET_FILE
from .filters import extract_email, get_profile_website, is_legit_investor
from .scraper import load_dataset, scrape_website_for_email
from .storage import init_db, save_results, get_all_from_db

console = Console()

def step_filter(records: list[dict]) -> list[dict]:
    passed =[]
    for record in records:
        ok, _ = is_legit_investor(record)
        if ok:
            passed.append(record)
    return passed

def step_extract_bio_info(records: list[dict]) -> list[dict]:
    enriched =[]
    for record in records:
        user = record.get("user", {})
        bio = user.get("description", "") or ""
        handle = user.get("handle", "")
        
        email_in_bio = extract_email(bio)
        profile_url = get_profile_website(user)

        enriched.append({
            "handle": handle,
            "name": user.get("name", ""),
            "bio": bio,
            "followers_count": user.get("followers_count", 0),
            "profile_url": profile_url,
            "email_in_bio": email_in_bio,
            "email_from_site": "",
            "final_email": email_in_bio
        })
    return enriched

async def step_scrape_websites(investors: list[dict]) -> list[dict]:
    needs_scrape = [r for r in investors if not r["email_in_bio"] and r["profile_url"]]
    if not needs_scrape:
        return investors

    batch_size = 10
    for i in range(0, len(needs_scrape), batch_size):
        batch = needs_scrape[i:i+batch_size]
        tasks =[scrape_website_for_email(r["profile_url"]) for r in batch]
        emails = await asyncio.gather(*tasks, return_exceptions=True)
        
        for record, email in zip(batch, emails):
            if isinstance(email, str) and email:
                for inv in investors:
                    if inv["handle"] == record["handle"]:
                        inv["email_from_site"] = email
                        if not inv["final_email"]:
                            inv["final_email"] = email
    return investors

async def run_pipeline(dataset_path: str):
    try:
        console.print(f"[cyan]Loading dataset:[/cyan] {dataset_path}")
        records = load_dataset(dataset_path)
        
        console.print("[cyan]Filtering legit investors...[/cyan]")
        legit = step_filter(records)
        
        console.print("[cyan]Extracting bio info...[/cyan]")
        investors = step_extract_bio_info(legit)
        
        console.print("[cyan]Scraping websites for emails (this may take a while)...[/cyan]")
        investors = await step_scrape_websites(investors)
        
        console.print("[cyan]Saving to JSON and DB...[/cyan]")
        save_results(investors)
        console.print("[bold green]Pipeline completed successfully![/bold green]")
        
    except Exception as e:
        console.print(f"[bold red]Error during pipeline:[/bold red] {e}")

def view_db():
    records = get_all_from_db()
    if not records:
        console.print("[yellow]Database is empty.[/yellow]")
        return
        
    table = Table(title=f"Curated Investors in DB ({len(records)})")
    table.add_column("Handle", style="cyan")
    table.add_column("Name", style="white")
    table.add_column("Final Email", style="green")
    table.add_column("Website", style="blue")

    for r in records:
        table.add_row(
            f"@{r['handle']}",
            r['name'],
            r['final_email'] or "—",
            r['profile_url'] or "—"
        )
    console.print(table)

def main():
    init_db()
    while True:
        console.print("\n[bold magenta]=== xradar Investor Pipeline ===[/bold magenta]")
        console.print("1. Run pipeline on default dataset")
        console.print("2. Run pipeline on custom dataset path")
        console.print("3. View all processed investors from database")
        console.print("4. Exit")
        
        choice = input("\nSelect an option (1-4): ").strip()
        
        if choice == "1":
            asyncio.run(run_pipeline(DATASET_FILE))
        elif choice == "2":
            path = input("Enter path to JSON dataset: ").strip()
            asyncio.run(run_pipeline(path))
        elif choice == "3":
            view_db()
        elif choice == "4":
            console.print("[dim]Goodbye![/dim]")
            break
        else:
            console.print("[red]Invalid choice. Please select 1-4.[/red]")

if __name__ == "__main__":
    main()