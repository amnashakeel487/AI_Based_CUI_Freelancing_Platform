"""
Check onboarding status for fa23-bse-117@cuilahore.edu.pk
"""
import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

email = "fa23-bse-117@cuilahore.edu.pk"

print(f"Checking status for: {email}\n")

# Find user by email
profiles = supabase.table("profiles").select("*").eq("email", email).execute()

if not profiles.data:
    print(f"❌ No profile found for {email}")
    exit(1)

profile = profiles.data[0]
user_id = profile["id"]
full_name = profile["full_name"]
role = profile["role"]

print(f"👤 User: {full_name}")
print(f"   Role: {role}")
print(f"   User ID: {user_id}\n")

if role != "freelancer":
    print(f"⚠️  Not a freelancer")
    exit(0)

# Check freelancer_profiles
fl_profiles = supabase.table("freelancer_profiles").select("*").eq("user_id", user_id).execute()

if not fl_profiles.data:
    print(f"❌ No freelancer_profiles row found!")
    print(f"Creating one now...")
    
    supabase.table("freelancer_profiles").insert({
        "user_id": user_id,
        "approval_status": "pending",
        "onboarding_complete": False,
        "profile_completion": 0,
    }).execute()
    
    print(f"✅ Created freelancer_profiles row")
    exit(0)

fl_profile = fl_profiles.data[0]
approval = fl_profile.get("approval_status")
onboarded = fl_profile.get("onboarding_complete")
completion = fl_profile.get("profile_completion", 0)
bio = fl_profile.get("bio", "")
title = fl_profile.get("professional_title", "")
experience = fl_profile.get("experience_level", "")

print(f"📊 Freelancer Profile Status:")
print(f"   Approval: {approval}")
print(f"   Onboarding complete: {onboarded}")
print(f"   Profile completion: {completion}%")
print(f"   Has bio: {'Yes' if bio else 'No'}")
print(f"   Has title: {'Yes' if title else 'No'}")
print(f"   Experience level: {experience or 'Not set'}\n")

# Check if profile has data
has_data = bool(title or bio or experience or fl_profile.get("program"))

if has_data and not onboarded:
    print(f"🔧 Profile has data but onboarding_complete is False!")
    print(f"   This causes the redirect loop.\n")
    print(f"   Fixing now...")
    
    supabase.table("freelancer_profiles").update({
        "onboarding_complete": True
    }).eq("user_id", user_id).execute()
    
    print(f"✅ Set onboarding_complete = True")
    print(f"\n👉 User should now be able to access dashboard")
    
elif not has_data and not onboarded:
    print(f"ℹ️  Profile is empty and onboarding incomplete.")
    print(f"   User needs to complete onboarding properly.")
    
elif onboarded:
    print(f"✅ Onboarding status is correct")
    print(f"   If user still can't access dashboard, check frontend routing logic")

print()
