"""
Script to check and fix onboarding_complete status for freelancers.
Run this if users who completed onboarding are stuck in a redirect loop.
"""
import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def check_and_fix_freelancer(email: str):
    """Check and fix onboarding status for a specific freelancer by email."""
    
    # Find user by email
    profiles = supabase.table("profiles").select("*").eq("email", email).execute()
    
    if not profiles.data:
        print(f"❌ No profile found for {email}")
        return
    
    profile = profiles.data[0]
    user_id = profile["id"]
    full_name = profile["full_name"]
    role = profile["role"]
    
    print(f"\n👤 Found: {full_name} ({email})")
    print(f"   Role: {role}")
    print(f"   User ID: {user_id}")
    
    if role != "freelancer":
        print(f"   ⚠️  Not a freelancer, skipping")
        return
    
    # Check freelancer_profiles
    fl_profiles = supabase.table("freelancer_profiles").select("*").eq("user_id", user_id).execute()
    
    if not fl_profiles.data:
        print(f"   ❌ No freelancer_profiles row found!")
        return
    
    fl_profile = fl_profiles.data[0]
    approval = fl_profile.get("approval_status")
    onboarded = fl_profile.get("onboarding_complete")
    completion = fl_profile.get("profile_completion", 0)
    
    print(f"   Approval: {approval}")
    print(f"   Onboarding complete: {onboarded}")
    print(f"   Profile completion: {completion}%")
    
    # Check if profile has meaningful data (indicating they completed onboarding)
    has_data = (
        fl_profile.get("professional_title") or
        fl_profile.get("bio") or
        fl_profile.get("experience_level") or
        fl_profile.get("program")
    )
    
    if has_data and not onboarded:
        print(f"\n   🔧 Profile has data but onboarding_complete is False. Fixing...")
        
        supabase.table("freelancer_profiles").update({
            "onboarding_complete": True
        }).eq("user_id", user_id).execute()
        
        print(f"   ✅ Set onboarding_complete = True")
    elif not has_data:
        print(f"\n   ⚠️  Profile appears empty - user may need to complete onboarding")
    else:
        print(f"\n   ✅ Status is correct")


if __name__ == "__main__":
    print("=" * 60)
    print("Freelancer Onboarding Status Checker & Fixer")
    print("=" * 60)
    
    email = input("\nEnter freelancer email: ").strip()
    check_and_fix_freelancer(email)
    
    print("\n" + "=" * 60)
