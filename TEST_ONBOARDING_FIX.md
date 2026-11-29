# Testing the Onboarding Bug Fix

## Changes Made

### 1. Backend: Explicit Field Setting in `/auth/me`
**File:** `backend/app/routers/auth.py`

**Changes:**
- Added logging to track profile loading
- Changed from `.update()` to explicit field assignment
- Ensures `onboarding_complete`, `approval_status`, `avg_rating`, and `profile_completion` are NEVER null
- Added handling for missing `freelancer_profiles` row

**Before:**
```python
if freelancer_response.data:
    profile_data.update(freelancer_response.data)
```

**After:**
```python
if freelancer_response.data:
    # Explicitly set freelancer fields - ensure they're never None
    profile_data["approval_status"] = freelancer_response.data.get("approval_status", "pending")
    profile_data["onboarding_complete"] = freelancer_response.data.get("onboarding_complete", False)
    profile_data["avg_rating"] = freelancer_response.data.get("avg_rating", 0.0)
    profile_data["profile_completion"] = freelancer_response.data.get("profile_completion", 0)
    
    logger.info(
        f"Freelancer profile loaded: approval={profile_data['approval_status']}, "
        f"onboarding_complete={profile_data['onboarding_complete']}, "
        f"completion={profile_data['profile_completion']}%"
    )
else:
    # Freelancer profile row missing - set defaults
    logger.warning(f"No freelancer_profiles row found for user {user.user_id}")
    profile_data["approval_status"] = "pending"
    profile_data["onboarding_complete"] = False
    profile_data["avg_rating"] = 0.0
    profile_data["profile_completion"] = 0
```

## How to Test

### Test Case 1: Existing Freelancer Login

1. **Open the application**
   - URL: http://localhost:5173
   
2. **Login with your existing freelancer account**
   - Use the email and password you used during registration

3. **Expected Behavior:**
   - If you've completed onboarding before: Should go to `/freelancer/dashboard`
   - If you haven't completed onboarding: Should go to `/onboarding/freelancer`

4. **Check backend logs:**
   ```
   Look for lines like:
   "Loading profile for user <user-id>, role=freelancer"
   "Freelancer profile loaded: approval=approved, onboarding_complete=True, completion=85%"
   ```

5. **Check browser DevTools:**
   - Open Network tab
   - Find the request to `/auth/me`
   - Check the response:
   ```json
   {
     "id": "...",
     "role": "freelancer",
     "approval_status": "approved",
     "onboarding_complete": true,  // ← This should be true!
     "profile_completion": 85
   }
   ```

### Test Case 2: Complete Onboarding and Verify

1. **If redirected to onboarding, complete the wizard:**
   - Fill in Personal info (name, headline)
   - Add at least one skill
   - Complete all 6 steps
   - Click "Complete Profile"

2. **Expected Behavior:**
   - Shows success toast: "Profile saved successfully!"
   - Redirects to `/freelancer/dashboard`
   - Backend logs show:
     ```
     "Freelancer profile loaded: approval=approved, onboarding_complete=True, completion=XX%"
     ```

3. **Log out and log back in:**
   - Should go directly to `/freelancer/dashboard`
   - Should NOT be redirected to onboarding again

### Test Case 3: Check Database State

If you're still having issues, check the database directly:

1. **Go to Supabase Dashboard:**
   - URL: https://app.supabase.com
   - Navigate to your project
   - Go to Table Editor → `freelancer_profiles`

2. **Find your profile row:**
   - Look for the row where `user_id` matches your user ID

3. **Check these fields:**
   - `approval_status`: Should be `approved` (if admin approved you)
   - `onboarding_complete`: Should be `true` (after completing wizard)
   - `profile_completion`: Should be a number 0-100

4. **If `onboarding_complete` is `false`:**
   - You need to complete the onboarding wizard
   - OR manually update it in Supabase:
   ```sql
   UPDATE freelancer_profiles
   SET onboarding_complete = true
   WHERE user_id = '<your-user-id>';
   ```

## Debugging Steps

### 1. Backend Logs
Watch the backend logs when you login:

```bash
# In your terminal, the backend should show:
INFO:     127.0.0.1:XXXXX - "GET /api/v1/auth/me HTTP/1.1" 200 OK
app.routers.auth - INFO - Loading profile for user <id>, role=freelancer
app.routers.auth - INFO - Freelancer profile loaded: approval=approved, onboarding_complete=True, completion=XX%
```

### 2. Frontend Auth Context
In browser console, check the auth context:

```javascript
// In browser DevTools console:
// This will show you the current user state
console.log(window.__REACT_DEVTOOLS_GLOBAL_HOOK__.getFiberRoots(1))

// Or add this temporarily to RequireAuth.jsx:
console.log('User data:', user)
console.log('Onboarded:', onboarded)
```

### 3. Network Requests
In browser DevTools → Network tab:

- Filter for `/auth/me`
- Check the response
- Verify `onboarding_complete` field exists and is `true`

## Common Issues & Solutions

### Issue 1: Still redirected to onboarding after completing wizard

**Possible Causes:**
1. Backend update didn't save to database
2. Cache not invalidated
3. Frontend didn't reload user data

**Solution:**
- Check backend logs for errors during `complete_onboarding` call
- Manually refresh the page after completing onboarding
- Check database state directly in Supabase

### Issue 2: `onboarding_complete` is `null` in API response

**Possible Causes:**
1. `freelancer_profiles` row doesn't exist
2. Field is `NULL` in database

**Solution:**
- Check if the freelancer_profiles row exists in Supabase
- If missing, complete the registration flow again
- If exists but NULL, run SQL update to set it to `false` or `true`

### Issue 3: Backend logs show "No freelancer_profiles row found"

**Possible Causes:**
- Registration flow incomplete
- Database constraint violation during registration

**Solution:**
- Complete the onboarding wizard
- Check Supabase logs for errors
- Manually create the freelancer_profiles row if needed

## Expected Behavior Summary

| Scenario | Expected Redirect | onboarding_complete | approval_status |
|----------|-------------------|---------------------|-----------------|
| New freelancer (not onboarded) | `/onboarding/freelancer` | `false` | `pending` or `approved` |
| Completed onboarding | `/freelancer/dashboard` | `true` | `approved` |
| Pending approval | `/pending-approval` | (any) | `pending` |
| Rejected freelancer | `/pending-approval` | (any) | `rejected` |
| Client | `/client/dashboard` | `true` (default) | `approved` (default) |

## Verification Checklist

- [ ] Backend server restarted with new code
- [ ] Can login successfully
- [ ] After onboarding, redirects to dashboard
- [ ] Subsequent logins go to dashboard (not onboarding)
- [ ] Backend logs show correct `onboarding_complete` value
- [ ] API response includes `onboarding_complete: true`
- [ ] Database has `onboarding_complete = true`
- [ ] No console errors in browser
- [ ] No backend errors in logs

## Next Steps

If the issue persists after these fixes:

1. **Collect diagnostic data:**
   - Backend logs during login
   - API response for `/auth/me`
   - Database state from Supabase
   - Browser console errors

2. **Check for race conditions:**
   - Add delays between onboarding completion and navigation
   - Verify cache invalidation is working

3. **Consider additional fixes:**
   - Add a manual "Reload Profile" button
   - Increase cache TTL to avoid premature invalidation
   - Add retry logic to `reloadUser()`

## Files Modified

1. `backend/app/routers/auth.py` - Fixed `/auth/me` endpoint
2. Created `FIX_ONBOARDING_BUG.md` - Analysis document
3. Created `TEST_ONBOARDING_FIX.md` - This testing guide

## Need Help?

If you're still experiencing the issue:
1. Share the backend logs
2. Share the `/auth/me` API response
3. Share the database row from `freelancer_profiles` table
4. Share any error messages from browser console
