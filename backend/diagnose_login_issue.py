"""
Diagnose why a user is being redirected to onboarding after login.
Checks both Supabase Auth and profiles tables.
"""
import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

print("=" * 80)
print("LOGIN ISSUE DIAGNOSTIC")
print("=" * 80 + "\n")

# Check all users in Supabase Auth
print("📧 Checking Supabase Auth users...\n")

try:
    # List all auth users (requires service role key)
    auth_response = supabase.auth.admin.list_users()
    
    if not auth_response:
        print("❌ Could not fetch auth users\n")
    else:
        users = auth_response
        print(f"Found {len(users)} auth user(s):\n")
        
        for user in users:
            email = user.email
            user_id = user.id
            user_meta = user.user_metadata
            role_in_meta = user_meta.get("role") if user_meta else None
            
            print(f"🔐 Auth User: {email}")
            print(f"   ID: {user_id}")
            print(f"   Role in metadata: {role_in_meta}")
            
            # Check if profile exists
            profile = supabase.table("profiles").select("*").eq("id", user_id).execute()
            
            if profile.data:
                p = profile.data[0]
                print(f"   ✅ Profile exists:")
                print(f"      Role: {p.get('role')}")
                print(f"      Name: {p.get('full_name')}")
                
                # If freelancer, check freelancer_profiles
                if p.get('role') == 'freelancer':
                    fl = supabase.table("freelancer_profiles").select("*").eq("user_id", user_id).execute()
                    
                    if fl.data:
                        fp = fl.data[0]
                        approval = fp.get("approval_status")
                        onboarded = fp.get("onboarding_complete")
                        
                        print(f"      Approval: {approval}")
                        print(f"      Onboarding complete: {onboarded}")
                        
                        if approval == "approved" and not onboarded:
                            print(f"      ⚠️  THIS IS THE ISSUE!")
                            print(f"      User is approved but onboarding_complete is False")
                            print(f"      This causes redirect to /onboarding/freelancer")
                        elif approval != "approved":
                            print(f"      ⚠️  User is not approved yet")
                            print(f"      This causes redirect to /pending-approval")
                        else:
                            print(f"      ✅ Status is correct")
                    else:
                        print(f"      ❌ NO freelancer_profiles row!")
                        print(f"      This will cause issues")
            else:
                print(f"   ❌ NO profile row in profiles table!")
                print(f"      User needs to complete /auth/register-complete")
            
            print()

except Exception as e:
    print(f"❌ Error accessing auth users: {e}")
    print(f"   The service role key may not have admin permissions\n")

print("=" * 80)
print("\nSUMMARY:")
print("- If user is 'approved' but 'onboarding_complete' is False → redirect loop")
print("- Solution: Set onboarding_complete = True in freelancer_profiles table")
print("=" * 80)
