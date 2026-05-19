import os
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_KEY")
supabase = create_client(url, key)

def list_records(table_name):
    print(f"\n--- Records in {table_name} ---")
    try:
        response = supabase.table(table_name).select("*").execute()
        if response.data:
            for row in response.data:
                print(row)
        else:
            print("No records found.")
    except Exception as e:
        print(f"Error fetching {table_name}: {e}")

if __name__ == "__main__":
    tables = ["users", "companies", "students", "drives", "rounds"]
    for table in tables:
        list_records(table)
