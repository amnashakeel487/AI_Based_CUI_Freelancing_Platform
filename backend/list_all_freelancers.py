"""
List all freelancers and their onboarding status
"""
import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

print("=" * 80)
print("ALL FREELANCERS IN DATABASE")
print("=" * 80 + "\n")

# Get all freelancer profiles
profiles = supabase.table("profiles").select("*").eq("role", "freelancer").execute()

if not profiles.data:
    print("❌ No freelancers found in database\n")
    exit(0)

print(f"Found {len(profiles.data)} freelancer(s):\n")

for profile in profiles.data:
    user_id = profile["id"]
    email = profile["email"]
    name = profile["full_name"]
    
    # Get freelancer_profiles data
    fl = supabase.table("freelancer_profiles").select("*").eq("user_id", user_id).single().execute()
    
    if fl.data:
        approval = fl.data.get("approval_status", "unknown")
        onboarded = fl.data.get("onboarding_complete", False)
        completion = fl.data.get("profile_completion", 0)
        
        status_icon = "✅" if (approval == "approved" and onboarded) else "⚠️"
        
        print(f"{status_icon} {name}")
        print(f"   Email: {email}")
        print(f"   Approval: {approval}")
        print(f"   Onboarded: {onboarded}")
        print(f"   Completion: {completion}%")
        print()
    else:
        print(f"❌ {name}")
        print(f"   Email: {email}")
        print(f"   NO freelancer_profiles row!")
        print()

print("=" * 80)
