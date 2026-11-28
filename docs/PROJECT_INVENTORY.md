# CUI Freelance Platform - Project Inventory

**Last Updated:** October 18, 2026  
**Phase:** 9 of 9 (Hardening Complete — Final)  
**Module:** Freelancer Module  
**Version:** 1.0.0

---

## Project Structure

```
d:\freelancing_platform\
├── frontend/                        # React + Vite UI
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/index.jsx         # ✅ Full UI library (unchanged)
│   │   │   ├── navigation/
│   │   │   │   ├── Sidebar.jsx      # ✅ (unchanged)
│   │   │   │   ├── Topbar.jsx       # ✅ Phase 4: uses AuthContext
│   │   │   │   └── navConfig.js     # ✅ (unchanged)
│   │   │   ├── ProjectCard.jsx      # ✅ (unchanged)
│   │   │   ├── SkillPicker.jsx      # ✅ (unchanged)
│   │   │   └── RequireAuth.jsx      # ✅ Phase 4: NEW route guard
│   │   ├── layouts/                 # ✅ All 3 unchanged
│   │   ├── context/
│   │   │   ├── AuthContext.jsx      # ✅ Phase 4: NEW (replaces RoleContext)
│   │   │   └── RoleContext.jsx      # ⚠️ Kept for reference; no longer used
│   │   ├── lib/
│   │   │   └── supabase.js          # ✅ Phase 4: NEW Supabase client
│   │   ├── services/
│   │   │   ├── api.js               # ✅ Phase 4: NEW fetch wrapper
│   │   │   ├── authService.js       # ✅ Phase 4: NEW auth functions
│   │   │   └── profileService.js    # ✅ Phase 4: NEW profile/onboarding
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── Login.jsx        # ✅ Phase 4: real signIn + routing
│   │   │   │   ├── Register.jsx     # ✅ Phase 4: real signUp + validation
│   │   │   │   ├── EmailVerification.jsx  # ✅ Phase 4: OTP + register-complete
│   │   │   │   ├── PasswordRecovery.jsx   # ✅ Phase 4: real reset/update
│   │   │   │   ├── RoleSelection.jsx      # ✅ Phase 4: local state (no RoleContext)
│   │   │   │   └── PendingApproval.jsx    # ✅ Phase 4: NEW pending/rejected screen
│   │   │   ├── onboarding/
│   │   │   │   └── FreelancerOnboarding.jsx # ✅ Phase 4: saves to backend
│   │   │   └── freelancer/          # ✅ All 17 pages (mock data, Phase 5+)
│   │   ├── routes/
│   │   │   └── AppRouter.jsx        # ✅ Phase 4: RequireAuth guards on all routes
│   │   ├── data/
│   │   │   └── mock.js              # ⚠️ Still used by freelancer pages (Phase 5+)
│   │   └── utils/
│   │       └── validate.js          # ✅ (unchanged)
│   ├── .env.example                 # ✅ Phase 4: NEW
│   └── package.json                 # ✅ Phase 4: +@supabase/supabase-js 2.45.4
│
├── backend/                         # FastAPI API
│   ├── app/
│   │   ├── main.py                  # ✅ Phase 3+4: auth + profile routers
│   │   ├── config.py                # ✅ Phase 3
│   │   ├── deps.py                  # ✅ Phase 3
│   │   ├── db.py                    # ✅ Phase 3
│   │   ├── routers/
│   │   │   ├── auth.py              # ✅ Phase 4: +register-complete endpoint
│   │   │   └── freelancer_profile.py # ✅ Phase 4: NEW profile/onboarding router
│   │   ├── schemas/
│   │   │   ├── auth.py              # ✅ Phase 4: +PostSignupRequest
│   │   │   └── profile.py           # ✅ Phase 4: NEW profile schemas
│   │   ├── services/                # ⏳ Phase 5+
│   │   └── tests/
│   │       ├── conftest.py          # ✅ Phase 3
│   │       ├── test_health.py       # ✅ Phase 3
│   │       └── test_auth.py         # ✅ Phase 4: fixed status-code assertion
│   ├── requirements.txt             # ✅ Phase 4: +email-validator 2.2.0
│   ├── .env.example                 # ✅ Phase 3
│   ├── pytest.ini                   # ✅ Phase 3
│   └── README.md                    # ✅ Phase 3
│
├── supabase/                        # Database migrations ✅ Phase 2
│   ├── migrations/
│   │   ├── 20261017000001_initial_schema.sql
│   │   ├── 20261017000002_rls_policies.sql
│   │   ├── 20261017000003_storage_buckets.sql
│   │   └── 20261017000004_seed_categories_skills.sql
│   ├── seed_demo.sql
│   ├── QUICK_REFERENCE.sql
│   └── README.md
│
└── docs/
    ├── PROJECT_INVENTORY.md         # This file
    ├── DATABASE_SETUP.md
    ├── RLS_TEST_CHECKLIST.md
    ├── COMMANDS_REFERENCE.md
    ├── PHASE_2_SUMMARY.md
    └── PHASE_3_SUMMARY.md
```

---

## Phase Completion Status

| Phase | Name | Status | Key Deliverables |
|-------|------|--------|-----------------|
| 1 | Audit & Plan | ✅ | Inventory, plan |
| 2 | Database | ✅ | 21 tables, RLS, storage, seeds |
| 3 | Backend Foundation | ✅ | FastAPI skeleton, JWT deps, /me, /health |
| 4 | Auth & Onboarding | ✅ | Supabase client, AuthContext, RequireAuth, real auth flows, PendingApproval, onboarding backend |
| 5 | Profile/Skills/Portfolio | ✅ | Skills router+tests, Portfolio router+tests, Profile/EditProfile real data, SkillPicker live catalog, useAsync hook |
| 6 | Projects/Recommendations/Proposals | ✅ | Projects router (search/filter/paginate/save), rule-based recommendation service+tests, bids router+tests, all three pages real data |
| 7 | Active Projects & Submissions | ✅ | Contracts router (list/detail/submit/dispute/deliverable-upload), Work.jsx rewrite with milestones+activity+file upload+dispute modal, 11 new tests |
| 8 | Messages/Notifications/Reviews/Earnings/Complaints/Settings | ✅ | Messages+Realtime, Notifications+Realtime, Reviews, Earnings/Transactions, Complaints, Settings+Premium AI placeholder — 6 routers, 5 services, 6 page rewrites, 20 new tests |
| 9 | Hardening | ✅ | Mock.js stripped to 2 utilities, RoleContext deleted, Dashboard real data, FreelancerOnboarding uses API categories, Landing.jsx inlined, traceability matrix, setup guide |
| — | — | — | — |

**Overall Progress:** 100% (9 of 9 phases) ✅

---

## Auth Flow (Phase 4) — End-to-End

```
Register → /register/freelancer
  │  validateEmail() → POST /auth/validate-registration  (domain check)
  │  supabase.auth.signUp()                              (creates auth.users row)
  ↓
/verify-email  (state carries email, role, full_name, phone)
  │  verifyEmailOtp()  → supabase.auth.verifyOtp()       (activates session)
  │  completeRegistration() → POST /auth/register-complete (creates profiles rows)
  │  reloadUser()  → GET /auth/me                        (loads AuthContext)
  ↓
/onboarding/freelancer  (RequireAuth requireRole="freelancer")
  │  wizard steps saved to sessionStorage per step
  │  "Complete Profile" → POST /freelancer/profile/onboarding/complete
  │  reloadUser()
  ↓
/freelancer/dashboard

Login → /login
  │  signIn() → supabase.auth.signInWithPassword()
  │  AuthContext onAuthStateChange → loadUserProfile() → GET /auth/me
  │  useEffect watches (user, loading) → routes by role + approval_status:
  │    freelancer pending/rejected  → /pending-approval
  │    freelancer onboarding incomplete → /onboarding/freelancer
  │    freelancer approved + complete → /freelancer/dashboard  (or from)
  │    client → /client/dashboard
  └─→ admin → /admin/dashboard (future)
```

---

## Route Map (complete)

### Public
- `/` — Landing

### Auth (no guard)
- `/role` — Role selection
- `/register/freelancer` — Registration
- `/register/client` — Registration
- `/verify-email` — OTP verification
- `/login` — Login
- `/forgot-password` — Password reset request
- `/reset-password` — New password form

### Guarded
- `/pending-approval` — `RequireAuth` (any role, no approval check)
- `/onboarding/freelancer` — `RequireAuth requireRole="freelancer"`
- `/onboarding/client` — `RequireAuth requireRole="client"`
- `/freelancer/*` — `RequireAuth requireRole="freelancer" requireApproval`
- `/client/dashboard` — `RequireAuth requireRole="client"`

### Freelancer dashboard routes (`/freelancer/...`)
dashboard, profile, profile/edit, skills, portfolio, projects, projects/:id, projects/:id/apply, recommendations, proposals, proposals/:id, active, active/:id, active/:id/submit, messages, notifications, reviews, earnings, transactions, settings, help

---

## Frontend Context & State

| Provider | Purpose | Status |
|----------|---------|--------|
| `AuthProvider` | Session, user profile, role, approval, signOut, reloadUser | ✅ Phase 4 |
| `ToastProvider` | Toast notifications | ✅ Existing |
| `RoleContext` | Demo-only role storage | ⚠️ Unused — remove in Phase 9 |

---

## Frontend Services

| File | Purpose | Status |
|------|---------|--------|
| `lib/supabase.js` | Supabase client (anon key) | ✅ Phase 4 |
| `services/api.js` | Authenticated fetch wrapper | ✅ Phase 4 |
| `services/authService.js` | signUp, signIn, signOut, verifyEmail, completeRegistration, getCurrentUser, resetPasswordRequest, updatePassword | ✅ Phase 4 |
| `services/profileService.js` | getProfile, updateProfile, completeOnboarding, getProfileCompletion | ✅ Phase 4 |
| `services/skillsService.js` | getMySkills, getSkillsCatalog, replaceSkills, addSkill, deleteSkill | ✅ Phase 5 |
| `services/portfolioService.js` | getPortfolio, createPortfolioItem, updatePortfolioItem, deletePortfolioItem, uploadPortfolioImage | ✅ Phase 5 |
| `services/projectsService.js` | getProjects, getProject, getCategories, getRecommendations, saveProject, unsaveProject | ✅ Phase 6 |
| `services/bidsService.js` | createBid, getMyBids, getBid, updateBid, withdrawBid | ✅ Phase 6 |
| `services/contractsService.js` | getMyContracts, getContractDetail, submitWork, raiseDispute, uploadDeliverable | ✅ Phase 7 |
| `services/messagesService.js` | getConversations, getMessages, sendMessage, markConversationRead | ✅ Phase 8 |
| `services/notificationsService.js` | getNotifications, markNotificationRead, markAllNotificationsRead | ✅ Phase 8 |
| `services/reviewsService.js` | getReviewSummary, getReviews | ✅ Phase 8 |
| `services/earningsService.js` | getEarningsSummary, getTransactions, getTransaction | ✅ Phase 8 |
| `services/complaintsService.js` | getMyComplaints, createComplaint | ✅ Phase 8 |

---

## Backend Routers & Endpoints

### Implemented

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Health check |
| GET | `/` | No | API root |
| POST | `/api/v1/auth/validate-registration` | No | Email domain check |
| GET | `/api/v1/auth/me` | JWT | Current user profile |
| POST | `/api/v1/auth/register-complete` | JWT | Create profiles rows post-signup |
| GET | `/api/v1/freelancer/profile/` | JWT freelancer | Get full profile |
| PUT | `/api/v1/freelancer/profile/` | JWT freelancer | Update profile fields |
| POST | `/api/v1/freelancer/profile/onboarding/complete` | JWT freelancer | Save onboarding + mark complete |
| GET | `/api/v1/freelancer/profile/completion` | JWT freelancer | Completion % + missing fields |
| GET | `/api/v1/freelancer/skills/` | JWT freelancer | My skills |
| GET | `/api/v1/freelancer/skills/catalog` | JWT | Skills catalog (search) |
| POST | `/api/v1/freelancer/skills/` | JWT freelancer | Add one skill |
| PUT | `/api/v1/freelancer/skills/` | JWT freelancer | Replace full skill list |
| DELETE | `/api/v1/freelancer/skills/{skill_id}` | JWT freelancer | Remove one skill |
| GET | `/api/v1/freelancer/portfolio/` | JWT freelancer | My portfolio |
| POST | `/api/v1/freelancer/portfolio/` | JWT freelancer | Create item |
| PUT | `/api/v1/freelancer/portfolio/{id}` | JWT freelancer | Update item |
| DELETE | `/api/v1/freelancer/portfolio/{id}` | JWT freelancer | Delete item |
| POST | `/api/v1/freelancer/portfolio/upload-url` | JWT freelancer | Signed image upload URL |

| GET | `/api/v1/projects/categories` | JWT approved FL | List categories |
| GET | `/api/v1/projects/` | JWT approved FL | Browse projects (filter/sort/paginate) |
| GET | `/api/v1/projects/{id}` | JWT approved FL | Project detail |
| POST | `/api/v1/projects/{id}/save` | JWT approved FL | Bookmark project |
| DELETE | `/api/v1/projects/{id}/save` | JWT approved FL | Remove bookmark |
| GET | `/api/v1/recommendations/projects` | JWT approved FL | Rule-based ranked projects |
| POST | `/api/v1/bids/` | JWT approved FL | Submit proposal |
| GET | `/api/v1/bids/` | JWT approved FL | My proposals (filter by status) |
| GET | `/api/v1/bids/{id}` | JWT approved FL | Proposal detail |
| PUT | `/api/v1/bids/{id}` | JWT approved FL | Edit pending proposal |
| POST | `/api/v1/bids/{id}/withdraw` | JWT approved FL | Withdraw pending proposal |
| GET | `/api/v1/contracts/` | JWT approved FL | My active contracts |
| GET | `/api/v1/contracts/{id}` | JWT approved FL | Workspace (milestones+activity+submissions) |
| POST | `/api/v1/contracts/{id}/submit` | JWT approved FL | Submit deliverable work |
| POST | `/api/v1/contracts/{id}/dispute` | JWT approved FL | Raise dispute |
| POST | `/api/v1/contracts/{id}/deliverable-upload-url` | JWT approved FL | Signed upload URL for deliverable |
| GET | `/api/v1/messages/conversations` | JWT approved FL | List conversations |
| GET | `/api/v1/messages/conversations/{id}/messages` | JWT approved FL | Get messages in conversation |
| POST | `/api/v1/messages/conversations/{id}/messages` | JWT approved FL | Send message |
| POST | `/api/v1/messages/conversations/{id}/read` | JWT approved FL | Mark conversation read |
| GET | `/api/v1/notifications/` | JWT approved FL | List notifications |
| POST | `/api/v1/notifications/{id}/read` | JWT approved FL | Mark one read |
| POST | `/api/v1/notifications/read-all` | JWT approved FL | Mark all read |
| GET | `/api/v1/reviews/summary` | JWT approved FL | Rating summary + breakdown |
| GET | `/api/v1/reviews/` | JWT approved FL | Full review list |
| GET | `/api/v1/earnings/summary` | JWT approved FL | Earnings summary |
| GET | `/api/v1/earnings/transactions` | JWT approved FL | Transaction list |
| GET | `/api/v1/earnings/transactions/{id}` | JWT approved FL | Single transaction |
| GET | `/api/v1/complaints/` | JWT approved FL | My complaints |
| POST | `/api/v1/complaints/` | JWT approved FL | File complaint |
| PUT | `/api/v1/account/settings` | JWT approved FL | Update settings |

---

## Dependencies

### Frontend
| Package | Version | Added |
|---------|---------|-------|
| react | 18.3.1 | Existing |
| react-dom | 18.3.1 | Existing |
| react-router-dom | 6.26.2 | Existing |
| lucide-react | 0.453.0 | Existing |
| tailwindcss | 3.4.13 | Existing |
| @supabase/supabase-js | **2.45.4** | Phase 4 |

### Backend (Python 3.12)
| Package | Version | Added |
|---------|---------|-------|
| fastapi | 0.143.3 | Phase 3 |
| uvicorn[standard] | 0.54.0 | Phase 3 |
| pydantic | 2.14.1 | Phase 3 |
| pydantic-settings | 2.16.0 | Phase 3 |
| supabase | 2.33.0 | Phase 3 |
| python-jose[cryptography] | 3.5.0 | Phase 3 |
| PyJWT | 2.15.1 | Phase 3 |
| python-multipart | 0.0.32 | Phase 3 |
| httpx | 0.28.1 | Phase 3 |
| **email-validator** | **2.2.0** | Phase 4 |
| pytest | 9.1.1 | Phase 3 |
| pytest-asyncio | 1.4.0 | Phase 3 |
| pytest-cov | 7.1.0 | Phase 3 |

---

## Test Results

### Backend (Phase 9 — Final)
```
87 passed, 0 failed — 1.33s
Python 3.12.2, pytest-9.1.1
```

| Test file | Count | Status |
|-----------|-------|--------|
| test_auth.py | 8 | ✅ |
| test_bids.py | 12 | ✅ |
| test_contracts.py | 11 | ✅ |
| test_health.py | 4 | ✅ |
| test_messages.py | 6 | ✅ |
| test_notifications.py | 3 | ✅ |
| test_portfolio.py | 10 | ✅ |
| test_recommendations.py | 12 | ✅ |
| test_reviews_earnings.py | 11 | ✅ |
| test_skills.py | 10 | ✅ |
| **Total** | **87** | **✅** |

### Frontend (Phase 9 — Final)
```
npm run build — ✅ PASSED
1702 modules, 0 errors, 0 warnings
Bundle: 424 kB JS, 25 kB CSS
```

---

## Mock Data Migration Status

`frontend/src/data/mock.js` exports — track what's been replaced:

| Export | Used by | Replace in Phase | Status |
|--------|---------|-----------------|--------|
| `currentUser` | Dashboard (partial) | Phase 5 | ✅ name+rating+completion done |
| `allSkills` | SkillPicker | Phase 5 | ✅ replaced with live catalog |
| `mySkills` | Skills page | Phase 5 | ✅ replaced with API |
| `portfolio` | Profile, Portfolio | Phase 5 | ✅ replaced with API |
| `experience` | Profile | Phase 5 | ✅ loaded via getProfile |
| `categories` | FreelancerOnboarding, Projects | Phase 6 | ✅ loaded from /projects/categories |
| `projects` | Dashboard, Projects | Phase 6 | ✅ replaced with API |
| `proposals` | Dashboard, Proposals | Phase 6 | ✅ replaced with API |
| `activeProjects` | Dashboard, Work | Phase 7 | ✅ replaced with API |
| `timeline` | Dashboard, Work | Phase 7 | ✅ loaded via getContractDetail |
| `conversations` | Messages | Phase 8 | ✅ replaced with API + Realtime |
| `notifications` | Notifications | Phase 8 | ✅ replaced with API + Realtime |
| `reviews` | Reviews | Phase 8 | ✅ replaced with API |
| `ratingBreakdown` | Reviews | Phase 8 | ✅ computed from API summary |
| `transactions` | Money | Phase 8 | ✅ replaced with API |
| `complaints` | Help | Phase 8 | ✅ replaced with API |
| `faqs` | Help | Phase 8 | ✅ inlined in Help.jsx (no API needed) |
| `formatPKR` | ProjectCard, Money | Keep (utility) | — |
| `formatDate` | Multiple | Keep (utility) | — |

---

## Environment Variables

### Frontend (`frontend/.env`)
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:8000/api/v1
```

### Backend (`backend/.env`)
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_JWT_SECRET=your-jwt-secret
ALLOWED_EMAIL_DOMAINS=comsats.edu.pk,cuilahore.edu.pk
FRONTEND_ORIGIN=http://localhost:5173
LOG_LEVEL=INFO
ENVIRONMENT=development
```

---

## SRS Traceability (Phase 4)

| Requirement | Description | Status |
|-------------|-------------|--------|
| FR-1.1 | Registration with COMSATS email | ✅ Backend validates domain, frontend enforces |
| FR-1.2 | Email domain restriction | ✅ `ALLOWED_EMAIL_DOMAINS` config, `/auth/validate-registration` |
| FR-1.3 | Pending approval state | ✅ `approval_status` in DB, `/pending-approval` screen, routing guard |
| FR-1.4 | Email verification | ✅ Supabase OTP flow wired |
| FR-1.5 | Password recovery | ✅ `resetPasswordForEmail` + `updateUser` wired |
| FR-4.1 | Admin must approve freelancers | ✅ `RequireAuth requireApproval` blocks dashboard; pending screen shown |
| UC-1.1 | Freelancer registers | ✅ Full flow: register → verify → register-complete → onboarding |
| UC-1.2 | Freelancer pending until approved | ✅ Login routing sends pending freelancers to `/pending-approval` |

---

## What Still Uses Demo Data

All `/freelancer/*` dashboard pages still import from `mock.js`. They render correctly but show static data. This is intentional — Phases 5–8 replace mock imports with service calls one resource at a time.

Pages with `DemoBadge` / `DemoNotice` that were **not** removed yet (waiting for real data):
- Dashboard, Profile, Skills, Portfolio, Projects, Proposals, Work, Messages, Notifications, Reviews, Money, Settings, Help

Auth pages where `DemoBadge`/`DemoNotice` **were removed** (real flows now active):
- ✅ Login, Register, EmailVerification, PasswordRecovery

---

## Known Gaps (Carried Forward)

1. `RoleContext.jsx` — still present, no longer imported anywhere. Remove in Phase 9 cleanup.
2. `ClientOnboarding.jsx` — still uses demo nav; no backend endpoint yet (client module is out of scope).
3. `useAsync` hook — ✅ added in Phase 5 (`frontend/src/hooks/useAsync.js`).
4. Avatar, portfolio, and deliverable uploads — ✅ all wired (Phase 5 + 7). Supabase Storage direct upload for avatars/portfolio; signed URL upload for private deliverables bucket.
5. Supabase Realtime subscriptions — wire in Phase 8 for messages and notifications.

---

## Next Phase: 9 — Hardening

- Remove unused mock exports from `data/mock.js` (keep only `formatPKR`, `formatDate`)
- Remove `RoleContext.jsx` (no longer imported anywhere)
- Confirm no duplicate routes, components, or services
- Accessibility and responsive pass
- Run frontend build, backend tests, and a manual end-to-end walk-through
- Final traceability table mapping screens/endpoints to SRS requirement IDs
- Setup guide with environment variables and run commands

---

## Change Log

### Phase 4 (October 17, 2026)
**Frontend changes (9 files)**
- `frontend/.env.example` — NEW, 3 env vars
- `frontend/package.json` — `+@supabase/supabase-js 2.45.4`
- `frontend/src/lib/supabase.js` — NEW Supabase client
- `frontend/src/services/api.js` — NEW authenticated fetch wrapper
- `frontend/src/services/authService.js` — NEW: signUp, signIn, signOut, verifyEmail, completeRegistration, getCurrentUser, resetPasswordRequest, updatePassword, getSession, refreshSession
- `frontend/src/services/profileService.js` — NEW: getProfile, updateProfile, completeOnboarding, getProfileCompletion
- `frontend/src/context/AuthContext.jsx` — NEW AuthProvider (replaces RoleContext)
- `frontend/src/components/RequireAuth.jsx` — NEW route guard
- `frontend/src/components/navigation/Topbar.jsx` — uses AuthContext, real sign-out
- `frontend/src/routes/AppRouter.jsx` — RequireAuth on all protected routes, +PendingApproval route
- `frontend/src/main.jsx` — AuthProvider (was RoleProvider)
- `frontend/src/pages/auth/Login.jsx` — real signIn, useEffect routing by role/status
- `frontend/src/pages/auth/Register.jsx` — real signUp, email validation, pass metadata in state
- `frontend/src/pages/auth/EmailVerification.jsx` — real OTP, completeRegistration, reloadUser
- `frontend/src/pages/auth/PasswordRecovery.jsx` — real resetPasswordForEmail / updateUser
- `frontend/src/pages/auth/RoleSelection.jsx` — local state (removed RoleContext dependency)
- `frontend/src/pages/auth/PendingApproval.jsx` — NEW pending/rejected screen
- `frontend/src/pages/onboarding/FreelancerOnboarding.jsx` — saves to backend via completeOnboarding

**Backend changes (5 files)**
- `backend/app/routers/auth.py` — +PostSignupRequest import, +`/register-complete` endpoint
- `backend/app/schemas/auth.py` — +PostSignupRequest model
- `backend/app/schemas/profile.py` — NEW: full profile schemas
- `backend/app/routers/freelancer_profile.py` — NEW: GET/PUT profile, POST onboarding/complete, GET completion
- `backend/app/main.py` — includes freelancer_profile router
- `backend/requirements.txt` — +email-validator 2.2.0
- `backend/app/tests/test_auth.py` — fixed status code assertion (401 vs 403)

### Phase 9 (October 18, 2026)
**Cleanup (5 files)**
- `frontend/src/data/mock.js` — stripped to 2 utility functions only (formatPKR, formatDate). All demo data exports removed.
- `frontend/src/context/RoleContext.jsx` — DELETED. Zero external imports. Replaced by AuthContext in Phase 4.
- `frontend/src/pages/freelancer/Dashboard.jsx` — full rewrite: real data via useAsync (getMyContracts, getMyBids, getRecommendations, getReviewSummary). No mock imports.
- `frontend/src/pages/onboarding/FreelancerOnboarding.jsx` — uses getCategories from API instead of mock.
- `frontend/src/pages/onboarding/ClientOnboarding.jsx` — inlined static categories (client module out of scope).
- `frontend/src/pages/freelancer/Help.jsx` — removed redundant `faqs` import from mock (uses inline FAQ_ITEMS).
- `frontend/src/pages/public/Landing.jsx` — inlined static preview data and FAQs. Removed DemoBadge import.

**New Documentation (2 files)**
- `docs/TRACEABILITY_MATRIX.md` — SRS FR/UC IDs mapped to screens, endpoints, tables, and tests
- `docs/SETUP_GUIDE.md` — complete setup instructions, env vars, E2E walkthrough, troubleshooting

**Test results:** 87/87 passed | **Build:** ✅ 1702 modules, 0 errors

**Final state:**
- Mock data: 0 exports remaining (only formatPKR + formatDate utilities)
- RoleContext: deleted
- TODO comments: 1 remaining (ClientOnboarding — client module, out of scope)
- Duplicate routes/components/services: 0
- All 17 freelancer pages: real data via API
- All 14 backend routers: functional with JWT auth
- Realtime: messages + notifications wired
- Storage: avatars + portfolio + deliverables all functional

### Phase 8 (October 18, 2026)
**Backend (16 files)**
- `backend/app/schemas/message.py` — NEW: ConversationItem, MessageItem, SendMessageRequest
- `backend/app/schemas/notification.py` — NEW: NotificationItem, MarkReadResponse
- `backend/app/schemas/review.py` — NEW: ReviewItem, ReviewSummary
- `backend/app/schemas/transaction.py` — NEW: TransactionItem, EarningsSummary
- `backend/app/schemas/complaint.py` — NEW: ComplaintCreate (subject/description validators), ComplaintItem
- `backend/app/schemas/account.py` — NEW: AccountSettingsUpdate
- `backend/app/routers/messages.py` — NEW: conversations list, messages, send, mark-read (all participant-verified)
- `backend/app/routers/notifications.py` — NEW: list, mark-one-read, mark-all-read
- `backend/app/routers/reviews.py` — NEW: summary (avg+breakdown), full list
- `backend/app/routers/earnings.py` — NEW: summary (released/held/refunded), transactions list, single transaction
- `backend/app/routers/complaints.py` — NEW: list, create
- `backend/app/routers/account.py` — NEW: PUT settings (visibility, notification prefs)
- `backend/app/main.py` — +6 new routers
- `backend/app/tests/test_messages.py` — NEW: 6 tests
- `backend/app/tests/test_notifications.py` — NEW: 3 tests
- `backend/app/tests/test_reviews_earnings.py` — NEW: 11 tests (reviews, earnings, complaints, settings auth gates)

**Frontend (11 files)**
- `frontend/src/services/messagesService.js` — NEW
- `frontend/src/services/notificationsService.js` — NEW
- `frontend/src/services/reviewsService.js` — NEW
- `frontend/src/services/earningsService.js` — NEW
- `frontend/src/services/complaintsService.js` — NEW
- `frontend/src/pages/freelancer/Messages.jsx` — full rewrite: useAsync + Supabase Realtime on INSERT, auto-scroll, mark-read, no mock
- `frontend/src/pages/freelancer/Notifications.jsx` — full rewrite: useAsync + Realtime on INSERT, mark-one/mark-all, tab filters, no mock
- `frontend/src/pages/freelancer/Reviews.jsx` — full rewrite: useAsync(getReviewSummary), real avg+breakdown, no mock
- `frontend/src/pages/freelancer/Money.jsx` — full rewrite: Earnings + Transactions via API, details modal, no DemoNotice/mock
- `frontend/src/pages/freelancer/Settings.jsx` — full rewrite: real password change via supabase.auth.updateUser, settings save via PUT, Premium AI Tools tab with "Coming soon" placeholder, no mock
- `frontend/src/pages/freelancer/Help.jsx` — full rewrite: FAQ inline, useAsync(getMyComplaints), createComplaint to backend, no mock

**Test results:** 87/87 passed | **Build:** ✅ 1702 modules, 0 errors

### Phase 7 (October 18, 2026)
**Backend (4 files)**
- `backend/app/schemas/contract.py` — NEW: MilestoneItem, ActivityItem, SubmissionItem, ContractListItem, ContractDetail, SubmitWorkRequest (notes≥10/link validation), DisputeRequest (reason≥20), DisputeResponse, SignedDeliverableUrlResponse
- `backend/app/routers/contracts.py` — NEW: GET / (active contracts), GET /{id} (workspace with milestones+activity+submissions), POST /{id}/submit (creates submission, sets project→submitted, activity log, client notification), POST /{id}/dispute (dedup check, activity log, admin notification), POST /{id}/deliverable-upload-url (signed URL for private bucket)
- `backend/app/tests/test_contracts.py` — NEW: 11 tests (6 schema validation, 5 auth gates)
- `backend/app/main.py` — +contracts router

**Frontend (2 files)**
- `frontend/src/services/contractsService.js` — NEW: getMyContracts, getContractDetail, submitWork, raiseDispute, uploadDeliverable (client-side file type+size guard, signed URL upload to private bucket)
- `frontend/src/pages/freelancer/Work.jsx` — full rewrite: ActiveProjects (useAsync(getMyContracts)), Workspace (4 tabs — overview/milestones/files/activity, dispute modal via raiseDispute), SubmitWork (file upload via uploadDeliverable + submitWork, link alternative, status guard)

**Test results:** 67/67 passed | **Build:** ✅ 1697 modules, 0 errors

### Phase 6 (October 18, 2026)
**Backend (10 files)**
- `backend/app/schemas/project.py` — NEW: ProjectListItem, ProjectDetail, ProjectListResponse, CategoryItem, SavedProjectResponse
- `backend/app/schemas/bid.py` — NEW: BidCreate (cover≥50/amount>0/days>0), BidUpdate, BidResponse
- `backend/app/schemas/recommendation.py` — NEW: RecommendedProject (match_percent, matched_skills, missing_skills, reason, engine)
- `backend/app/services/recommendation.py` — NEW: `score_project()` pure function (level weights 3/2/1, +5 category bonus, capped at 100), `rank_projects()` helper
- `backend/app/routers/projects.py` — NEW: GET /categories, GET / (filter/sort/paginate), GET /{id}, POST/{id}/save, DELETE/{id}/save
- `backend/app/routers/recommendations.py` — NEW: GET /projects (calls recommendation service)
- `backend/app/routers/bids.py` — NEW: POST, GET, GET/{id}, PUT/{id}, POST/{id}/withdraw (all require approved freelancer; duplicate-bid and closed-project checks)
- `backend/app/main.py` — +projects, recommendations, bids routers
- `backend/app/tests/test_bids.py` — NEW: 12 tests (schema validation + auth gates)
- `backend/app/tests/test_recommendations.py` — NEW: 12 tests (scoring edge cases, rank_projects sorting/engine/saved)

**Frontend (4 files)**
- `frontend/src/services/projectsService.js` — NEW: getProjects, getProject, getCategories, getRecommendations, saveProject, unsaveProject
- `frontend/src/services/bidsService.js` — NEW: createBid, getMyBids, getBid, updateBid, withdrawBid
- `frontend/src/pages/freelancer/Projects.jsx` — full rewrite: BrowseProjects (server-side filter/sort/paginate, optimistic save), ProjectDetails (real data, skill tone match), Recommendations (live scores, matched/missing skills, reason, rule-based label)
- `frontend/src/pages/freelancer/Proposals.jsx` — full rewrite: MyProposals (real withdraw), ProposalDetails (real bid + project), SubmitProposal (createBid / updateBid with edit detection, portfolio item selector)

**Test results:** 56/56 passed | **Build:** ✅ 1696 modules, 0 errors

### Phase 5 (October 18, 2026)
**Backend (7 files)**
- `backend/app/schemas/skill.py` — NEW: SkillAddRequest, SkillsReplaceRequest, SkillCatalogItem, FreelancerSkillItem (with validators for blank name, invalid level, case-insensitive duplicate detection)
- `backend/app/schemas/portfolio.py` — NEW: PortfolioItemCreate/Update/Response, SignedUploadUrlResponse (validators for blank title, bad URL, CSV technologies coercion)
- `backend/app/routers/freelancer_skills.py` — NEW: GET /, GET /catalog, POST /, PUT / (replace), DELETE /{skill_id}
- `backend/app/routers/freelancer_portfolio.py` — NEW: GET /, POST /, PUT /{id}, DELETE /{id}, POST /upload-url
- `backend/app/main.py` — +skills and portfolio routers
- `backend/app/tests/test_skills.py` — NEW: 10 tests (schema validation + auth gates)
- `backend/app/tests/test_portfolio.py` — NEW: 10 tests (schema validation + auth gates)

**Frontend (7 files)**
- `frontend/src/hooks/useAsync.js` — NEW: shared data-fetching hook (reducer, cancellation, reload)
- `frontend/src/services/skillsService.js` — NEW: getMySkills, getSkillsCatalog, replaceSkills, addSkill, deleteSkill
- `frontend/src/services/portfolioService.js` — NEW: getPortfolio, create/update/deletePortfolioItem, uploadPortfolioImage
- `frontend/src/components/SkillPicker.jsx` — replaced `allSkills` mock import with live `/freelancer/skills/catalog` calls (250ms debounce)
- `frontend/src/pages/freelancer/Skills.jsx` — full rewrite: useAsync(getMySkills), replaceSkills() on save, isDirty guard
- `frontend/src/pages/freelancer/Portfolio.jsx` — full rewrite: useAsync(getPortfolio), full CRUD via API, image upload
- `frontend/src/pages/freelancer/Profile.jsx` — full rewrite: useAsync(getProfile), real avatar, skills, portfolio, experience; EditProfile saves via updateProfile(), avatar upload via Supabase Storage
- `frontend/src/pages/freelancer/Dashboard.jsx` — firstName + avg_rating from AuthContext, completion% from getProfileCompletion()

**Test results:** 32/32 passed | **Build:** ✅ 1694 modules, 0 errors

### Phase 3 (October 17, 2026)
- Created 20 backend files: FastAPI skeleton, config, JWT deps, auth router, test suite

### Phase 2 (October 17, 2026)
- Created 11 database files: 4 migrations, seed, 5 docs, 2 readmes

### Phase 1 (October 17, 2026)
- Audit of existing frontend, implementation plan

---

**Last Updated:** October 18, 2026  
**Version:** 1.0.0 (Phase 9 Complete — Final Release)

---

## Account Settings Page — Full Redesign (5-Section Layout)

**Route:** `/freelancer/settings` (enhanced in place — no new route, no duplicate page)

**File:** `frontend/src/pages/freelancer/Settings.jsx` — complete rewrite from tab shell to vertical settings-nav layout.

**Sections (all inside one page, left-side vertical menu):**
1. **Personal Information** — Full Name, Email (read-only, Supabase-managed), Phone, Country, City, Headline; required+email validation, Save/Cancel with dirty-state tracking, success toast
2. **Account Security** — Change Password (real, via `supabase.auth.updateUser`; show/hide per field, `passwordIssues` validation, match check) + Login Security status + demo 2FA toggle (clearly labeled demo-only)
3. **Notifications** — 7 toggles (Email, Messages, Proposals, Projects, Payments, Deadlines, Announcements) with Save/Cancel; labeled demo preferences
4. **Privacy** — Profile Visibility radio (Public/Clients/Private), Show Portfolio, Show Contact, Allow Recommendations; Save/Cancel; labeled demo
5. **Account Management** — Account status/plan/member-since overview, Download My Data (real JSON blob download of demo profile + prefs), Deactivate/Delete with confirm dialogs (demo-only, no destructive actions), Log out

**Sidebar:** existing "Settings" item reused (after AI Tools, before Help) — no navConfig changes needed.

**Design:** navy #102B52 / brand #1769E8 / page #F4F7FC / pale #EBF4FF, white cards, existing `Button`/`Badge`/`ConfirmDialog`/`useToast`/`cn`, responsive lg: two-column, mobile stacked.

**Build:** `npm run build` → 1702 modules, 0 errors ✅

**Demo-only limitations:**
- Personal info, notification, and privacy saves persist in page state only (backend `PUT /account/settings` stubbed/catches errors); no cross-session persistence
- 2FA toggle, deactivate/delete are UI demonstrations
- Data download contains demo profile data
- Password change is REAL (Supabase) — the only live backend action

---

## Help & Support Page — Full Redesign

**Route:** `/freelancer/help` (enhanced in place — no new route; existing "Help" sidebar item after Settings reused)

**File:** `frontend/src/pages/freelancer/Help.jsx` — rewritten from flat FAQ + backend complaint form to a full help center.

**Sections:**
- **Hero + Search** — navy hero with LifeBuoy icon, search bar ("Search for help, questions, or topics..."), searches FAQ questions AND answers
- **6 Help Category Cards** — Getting Started, Finding Projects, Proposals, Managing Projects, Payments & Earnings, Account & Security; clicking filters the FAQ list (toggle-able, clear-filter link)
- **FAQ Accordions** — 19 FAQs grouped by category, expand/collapse, search + category filtering with result count, empty state ("No matching questions") with pointer to contact support
- **Contact Support Form** — Full Name, Email, Issue Category (6 options), Subject, Message; full validation (required, email format, min 20 chars); demo submission adds ticket to in-session list, clears form, explicitly states no real ticket is sent
- **My Support Requests** — 3 seeded demo tickets (labeled Demo data) with Ticket ID / subject / date / category / status (Open, In Progress, Resolved); form submissions append to the list for the session
- **Helpful Resources** — 6 internal links to Profile, Skills, Browse Projects, My Proposals, Active Projects, Account Settings (all existing routes)

**Note:** the previous version's real backend complaint submission (`complaintsService` + `useAsync`) was removed per the frontend-demo-only requirement; the complaints router remains in the backend for later re-connection.

**Build:** `npm run build` → 1701 modules, 0 errors ✅

**Demo-only limitations:** support request form and ticket list are session-only; no real support email/phone; payment and account FAQ answers note demo status of those features.

---

## Performance Audit — 30-Second Navigation Delay (FIXED)

**Root cause:** Every backend API request re-verified the user by making 3 *sequential* Supabase (Tokyo region) round-trips (`/auth/v1/user` → `profiles` → `freelancer_profiles`), ~1.1s of pure auth overhead per request. Each page fires 3–5 endpoints (Dashboard: 5), each with its own sequential queries, so opening any page accumulated 15–30s of network latency. Frontend rendered nothing until those responses arrived.

**Fixes:**
1. `backend/app/deps.py` — per-token auth cache (SHA-256 key, 120s TTL, `invalidate_user_cache()` exported). Repeated requests within a session skip all 3 verification round-trips. 401 message aligned to "Invalid authentication token" (test expectation).
2. `backend/app/routers/freelancer_profile.py` — `invalidate_user_cache()` called after profile/onboarding mutations; `/completion` GET queries parallelized via ThreadPoolExecutor (2.4s → 0.47s).
3. `frontend/src/services/api.js` — 20s TTL GET-response cache; any mutation (POST/PUT/DELETE) clears it; `get(endpoint, { force })` bypass option.
4. `frontend/src/hooks/useAsync.js` — `reload()` clears the GET cache so manual reloads always refetch.
5. Removed artificial 300ms `setTimeout` in Proposals.jsx edit-save; converted raw `<a href="/login">` (RoleSelection) and PublicLayout footer anchors to React Router `Link` (no full-page reloads).

**Measured (auth-token API calls, cold = first call, warm = cached auth):**
| Endpoint | Before | After (warm) |
|---|---|---|
| GET /freelancer/profile | 11.5s | 0.6s |
| GET /freelancer/profile/completion | 2.4s | 0.47s |
| GET /projects/ | — | 0.75–1.8s |
| GET /bids/ | — | 0.45–0.8s |
| GET /notifications/ | — | 0.5–0.7s |
| GET /earnings/summary | — | 0.64–1.2s |
| GET /recommendations/projects | — | 2.5s |
| Revisit of any page (frontend GET cache) | full refetch | ~0ms |

**Build:** `npm run build` 0 errors; backend pytest **87/87 passing**. Test user used for measurement was deleted from Supabase (auth user + profile rows).

**Remaining limitations:** first request per token still pays ~1.5–2.5s (real verification); recommendations endpoint still does several sequential queries (~2.5s) — parallelization is a future optimization; auth cache means an admin approval change can take up to 120s to be reflected for an already-active session (mitigated by `invalidate_user_cache` on the onboarding/profile mutation paths).

---

## Sidebar Redesign — Collapsible Navigation Groups

**Files:** `frontend/src/components/navigation/navConfig.js` (grouped structure), `frontend/src/components/navigation/Sidebar.jsx` (collapse/expand logic). No other file touched — `DashboardLayout` passes `freelancerNav` unchanged; all routes and pages preserved.

**Structure (7 groups + 1 direct link):**
- **Dashboard** (direct NavLink)
- **My Profile** → Profile, Skills Management, Portfolio
- **Find Work** → Browse Projects, AI Recommendations, My Proposals
- **My Work** → My Active Projects
- **Communication** → Messages, Notifications
- **Finance & Reputation** → Earnings & Payments, Transactions, Reviews & Ratings
- **AI Workspace** → AI Tools
- **Account & Support** → Account Settings, Help & Support

(Transactions — an existing page not listed in the brief — was placed under Finance & Reputation so it remains reachable.)

**Behavior:**
- Group heading toggles expand/collapse (chevron-right collapsed, chevron-down expanded), smooth 200ms grid-rows transition; heading never navigates
- Active route's group auto-opens via `useLocation` effect — covers direct URL, refresh, Back/Forward; manual expansions persist (union with active group)
- Nested routes (e.g. `/freelancer/projects/:id`, `/freelancer/profile/edit`, `/freelancer/active/:id/submit`) map to their parent group via prefix matching
- Active child: pale-blue (`bg-brand-pale`) + brand-blue text; inactive: slate-300 on navy; children indented with a subtle left border
- Child links use React Router `NavLink`; drawer closes on selection (existing mobile behavior); no anchors, no reloads, no added delays

**Build:** `npm run build` → 0 errors.

---

## Landing Page — Professional Redesign

**Route redesigned:** `/` (existing `Landing.jsx` inside `PublicLayout` — no new pages or routes).

**Files modified:**
- `frontend/src/layouts/PublicLayout.jsx` — new sticky navbar (Home, Explore Projects, How It Works, Features, About Us, Login, Get Started) with smooth-scroll section buttons instead of reload-causing hash anchors; animated mobile hamburger menu; new 5-column footer (brand, Platform, For Freelancers, For Clients) with only real routes/sections — invented placeholder email removed
- `frontend/src/pages/public/Landing.jsx` — complete section redesign

**Sections implemented:** Hero (new headline "Turn Your Skills Into Real Opportunities", dual CTAs + client link, layered recommendation-card visual with floating badges, subtle brand-pale shapes) → Platform Highlights (4 benefit cards, no invented stats) → How It Works (dual 4-step paths for freelancers and clients) → Explore Opportunities (4 demo PKR project cards, clearly labeled demo, "sign in to browse live" CTA) → AI-Powered Features (navy dark section, 6 cards, honest "progressive rollout" note) → Freelancer & Client split panels → Why Choose Our Platform (6-card grid, `id="about"`) → Final CTA (navy, "Your Next Opportunity Starts Here").

**CTAs verified against existing routes:** `/login`, `/role`, `/register/freelancer`, `/register/client`; in-page sections use `scrollIntoView` (no reloads). No backend, auth, or freelancer-module changes.

**Build:** `npm run build` → 0 errors (pre-existing chunk-size warning only).

---

## Client Authentication Selection — /client/auth

**New file:** `frontend/src/pages/auth/ClientAuth.jsx`

**Modified files:**
- `frontend/src/routes/AppRouter.jsx` — added `<Route path="/client/auth" element={<ClientAuth />} />` inside the existing `<AuthLayout wide>` block; imported `ClientAuth`
- `frontend/src/pages/auth/RoleSelection.jsx` — client card `to` changed from `/register/client` to `/client/auth`

**Route:** `/client/auth` — rendered inside `AuthLayout wide` (same layout as `/role`)

**Flow:**
```
/role  → "Continue as Client"
  ↓
/client/auth  (new selection page)
  ├── "Create Client Account"  →  /register/client  (existing 3-step form, unchanged)
  └── "Login as Client"        →  /login            (existing shared login; routes to /client/dashboard by role)
```

**What was NOT changed:** `/register/client` three-step form, `Login.jsx`, `AuthContext`, `RequireAuth`, any freelancer routes or pages.

**Role separation preserved:** freelancer path (`/role` → `/register/freelancer`) untouched; client path now has an intermediate selection step; `Login.jsx` already routes by `profile.role` so both roles share the same login page safely.

**Build:** `npm run build` → 0 errors.

---

## Client Registration Flow — Audit & Fixes

**Files modified:**
- `frontend/src/pages/auth/Register.jsx` — implemented real 3-step flow (was static "Step 1 of 3" label on a single page); fixed "Change role" link to `/client/auth` for clients (was `/role`); per-step validation (step 0: name/phone, step 1 client: email/type/org, step 2: password/confirm/terms)
- `frontend/src/pages/onboarding/ClientOnboarding.jsx` — prefills name/phone from auth state; calls `/auth/register-complete` (idempotent) to persist updated name/phone; calls `/account/onboarding-complete` with graceful fail; calls `reloadUser()`; removed TODO silent-discard
- `backend/app/routers/auth.py` — `/register-complete` now UPDATEs existing profiles row (name/phone) instead of silently skipping; `/auth/me` returns `onboarding_complete: True` and `approval_status: "approved"` for clients
- `backend/app/deps.py` — `get_current_user` sets `approval_status="approved"` and `onboarding_complete=True` for client role (was `None` / `None`)

**Bugs fixed:**
1. "Step 1 of 3" misleading label → real 3-step paginated form with per-step validation and Back/Next/Create account navigation
2. "Change role" link pointed to `/role` for clients → now points to `/client/auth`
3. `ClientOnboarding.jsx` saved nothing to backend (TODO) → now calls `register-complete` idempotently
4. `/auth/me` returned `onboarding_complete: null` for clients → returns `True` (clients have no approval gate)
5. `deps.py` set `approval_status=None, onboarding_complete=None` for clients → now `"approved"` / `True`

**Role separation:** freelancer registration, approval flow, `freelancer_profiles` table, `requireApproval` guard all untouched.

**Tests:** backend 87/87 passing; frontend `npm run build` 0 errors.

---

## Client Login Flow — Audit Results

**Files modified:** `frontend/src/pages/auth/Login.jsx` only — added password show/hide toggle (Eye/EyeOff icons).

### Flow trace verified (code walkthrough)

```
/login  →  supabase.auth.signInWithPassword()
         ↓
     fetch /auth/me  (8s timeout, falls back to Supabase user_metadata)
         ↓
     routeAfterLogin(profile)
         role === 'client'   →  /client/dashboard  ✓
         role === 'freelancer' + approved + onboarded  →  /freelancer/dashboard  ✓
         role === 'freelancer' + pending/rejected  →  /pending-approval  ✓
         role === 'freelancer' + approved + !onboarded  →  /onboarding/freelancer  ✓
```

### Role protection verified

| Scenario | Guard | Result |
|---|---|---|
| Client hits `/freelancer/...` | `RequireAuth requireRole="freelancer"` | Redirected to `/client/dashboard` ✓ |
| Freelancer hits `/client/dashboard` | `RequireAuth requireRole="client"` | Redirected to `/freelancer/dashboard` ✓ |
| Unauthenticated hits any dashboard | `RequireAuth` | Redirected to `/login` with `state.from` ✓ |
| Client hits `/pending-approval` | `RequireAuth` only | Accessible (no role gate) — acceptable |

### Client onboarding/approval status (confirmed correct)

Clients have no admin approval step and no mandatory onboarding gate (`requireApproval` is never passed on client routes). `deps.py` and `auth.py /me` both return `approval_status="approved"` and `onboarding_complete=True` for clients. This is the intended policy — clients can reach their dashboard immediately after registration.

`RequireAuth.requireApproval` gate only fires on `/freelancer` routes — freelancer approval flow is completely unchanged.

### Login UI fix

`Login.jsx` previously had no password visibility toggle despite the spec requiring it. Added Eye/EyeOff button using existing `Field` component (from ui/index.jsx) + raw `<input>` with controlled `type={showPw ? 'text' : 'password'}` — consistent with `Settings.jsx` and the new `Register.jsx`.

**Tests:** backend 87/87; frontend `npm run build` 0 errors.

---

## Client Dashboard — Implementation

**Route:** `/client/dashboard` (also `/client` → redirects here via route index)

**Files created/modified:**
- `frontend/src/pages/client/ClientDashboard.jsx` — full rewrite of placeholder
- `frontend/src/components/navigation/navConfig.js` — added `clientNav` export (Dashboard direct link + Projects / Hiring / Communication / Account & Support groups for future pages)
- `frontend/src/routes/AppRouter.jsx` — client route restructured to use `<DashboardLayout items={clientNav} roleLabel="Client" base="/client">` with nested `<Route path="dashboard">` (mirrors freelancer pattern exactly)

**Dashboard sections:**
- Welcome header (live name from AuthContext, greeting by time-of-day, Post a Project + Find Freelancers CTAs)
- 4 stat cards (Total Projects, Active Projects, Proposals Received, Hired Freelancers) — demo data
- Recent Projects table (title, category, budget, status, proposals count, deadline, View button) — demo data
- Recent Proposals (freelancer name+initials avatar, skills, project, amount, date, status, View) — demo data
- Recent Activity timeline (5 items, icon + text + relative time) — demo data
- Quick Actions (Post a Project, Find Freelancers, Review Proposals, Open Messages) — links to future client routes

**Sidebar:** `clientNav` — Dashboard (direct), Projects group (Post a Project, My Projects), Hiring group (Proposals Received, Hired Freelancers), Communication group (Messages, Notifications), Account & Support group — all future pages use real routes; none are implemented yet. The collapsible Sidebar component is shared and handles clientNav the same way it handles freelancerNav.

**Role separation:** client route uses `RequireAuth requireRole="client"`; freelancer dashboard uses `requireRole="freelancer" requireApproval`. Neither can access the other's routes. The DashboardLayout receives separate `items`/`roleLabel`/`base` props for each role.

**Data sources:** all dashboard data is demo (DemoNotice displayed). Real data will come from future `/api/v1/client/*` endpoints.

**Quick Action routes that need implementation:** `/client/projects/post`, `/client/projects`, `/client/proposals`, `/client/messages`

**Tests:** backend 87/87; frontend `npm run build` 0 errors.

---

## Post a Project — /client/projects/post

**Files created / modified:**
- `frontend/src/pages/client/PostProject.jsx` — new 4-step wizard
- `frontend/src/routes/AppRouter.jsx` — `<Route path="projects/post">` added inside client `DashboardLayout` block; `PostProject` imported
- `frontend/src/services/projectsService.js` — `createProject(data)` appended
- `backend/app/routers/projects.py` — `POST /api/v1/projects/` endpoint added (client-only), `_resolve_or_create_skill` helper, new schemas imported
- `backend/app/schemas/project.py` — `ProjectCreate` (Pydantic, with `field_validator` on title/description/budget/project_type) and `ProjectCreateResponse` schemas added

**4-step wizard:**
| Step | Fields | Validation |
|---|---|---|
| 1 — Project Info | Title, Category (live from `/projects/categories`), Description | Required; desc ≥ 50 chars |
| 2 — Skills & Requirements | Skills (tag input, Enter/Add), Experience Level (button group), Requirements (list) | ≥ 1 skill required |
| 3 — Budget & Timeline | Project Type (Fixed/Hourly toggle cards), Min PKR, Max PKR, Deadline (date picker) | Both budgets required + positive; max ≥ min |
| 4 — Review & Publish | Read-only summary with per-section Edit links | — |

**API:** `POST /api/v1/projects/` — requires `role=client` (403 otherwise). Fields: `title`, `description`, `category`, `skills[]`, `requirements[]`, `experience_level`, `project_type`, `budget_min`, `budget_max`, `deadline`. Returns `{ id }`. Resolves/creates skill rows in `skills` table, attaches via `project_skills`. On success → `clearApiCache()` + navigate to `/client/projects`.

**Behavior:** values preserved across steps; Back restores previous state; Cancel link to dashboard; duplicate-submit prevention via `submitted` flag; loading state on Publish button.

**Tests:** backend 87/87; `npm run build` 0 errors.

**Remaining limitations:** `/client/projects` (My Projects list) still shows 404 — it is the next Client Module page to build. The `POST /projects/` endpoint is new and not yet covered by backend tests (test file for client project endpoints can be added in the next task).

---

## My Projects — /client/projects

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/MyProjects.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `<Route path="projects">` added under `/client` layout; `MyProjects` imported |
| `frontend/src/services/projectsService.js` | Rewritten: added `getMyClientProjects`, `cancelProject`; existing functions preserved |
| `frontend/src/services/api.js` | `patch()` function added |
| `backend/app/routers/projects.py` | `GET /mine` + `PATCH /{id}/status` endpoints; `budget_min` stored and returned; `_build_project_item` + `_get_proposal_counts` helpers |
| `backend/app/schemas/project.py` | `ProjectListItem` gains `budget_min`, `proposal_count`, `client_id`; `ProjectStatusUpdate` added; `ClientProjectListResponse` added |
| `backend/app/tests/test_client_projects.py` | New: 17 tests |
| `supabase/run_once.sql` | `budget_min DECIMAL(10,2)` column added to `projects` table definition |

**Budget min/max fix:** `budget_min` was received by `ProjectCreate` but silently discarded — only `budget_max` was stored as `budget`. Fixed: `budget_min` is now a separate column in `projects`, stored and returned in all project responses. Frontend `MyProjects.jsx` displays the full range "PKR min – PKR max" when both values exist.

**DB migration needed:** Run the following in the Supabase SQL editor to add the column to the live database:
```sql
ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget_min DECIMAL(10,2);
```

**New backend endpoints:**
- `GET /api/v1/projects/mine` — client-only, `client_id = user.user_id` enforced server-side, supports `q`, `status`, `category`, `sort` (newest/oldest/budget_high/budget_low), `page`, `page_size`
- `PATCH /api/v1/projects/{id}/status` — client-only, ownership verified, only `cancelled` status accepted (open projects only)

**Page features:** 4 stat cards (clickable to filter by status), search bar, status/category/sort filters with active chips + clear button, responsive 1–3 column project card grid, proposal count + deadline on each card, Cancel button with `ConfirmDialog`, demo data fallback with `DemoNotice` when backend is unreachable, `Pagination` component.

**Tests:** 104/104 passing (17 new). Covers: schema validation (empty title/description, invalid project type, budget_max < budget_min, equal min/max, optional fields), `ProjectStatusUpdate` (only "cancelled" accepted), auth gates (no token → 403, invalid token → 401), `ProjectListItem` response shape (budget_min optional, proposal_count defaults 0).

**Build:** `npm run build` → 0 errors.

**navConfig:** `clientNav` already had `{ to: '/client/projects', label: 'My Projects' }` — no change needed.

**Remaining limitations:**
- `/client/projects/{id}` (project detail view for clients) not yet built — View button links to it but shows 404
- `/client/proposals?project={id}` (proposal list filtered by project) not yet built
- `budget_min` column must be added to the live Supabase DB via the SQL migration above before the create + mine endpoints return correct data

---

## Proposals Received — /client/proposals

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ProposalsReceived.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `<Route path="proposals">` added under `/client`; `ProposalsReceived` imported |
| `frontend/src/services/bidsService.js` | `getProposalsForClient`, `decideOnProposal` added; `patch` imported from api.js |
| `backend/app/routers/bids.py` | `GET /bids/for-client`, `PATCH /bids/{id}/decision` endpoints added; `_enrich_client_bids` helper |
| `backend/app/schemas/bid.py` | `ClientBidView`, `ClientBidListResponse`, `BidDecision` schemas added |
| `backend/app/tests/test_client_proposals.py` | New: 15 tests |

**New endpoints:**
- `GET /api/v1/bids/for-client` — client-only. Fetches proposals received on the client's own projects. Ownership enforced: project IDs are determined by `projects.client_id = user.user_id` server-side. Supports `project_id`, `status`, `q` (freelancer name search), `sort` (newest/oldest), `page`, `page_size`.
- `PATCH /api/v1/bids/{id}/decision` — client-only. Accepts `{ decision: "accepted"|"rejected", client_response?: string }`. Verifies ownership of the project. Only pending bids can be decided. Accepting a proposal automatically sets the project `status → in_progress`.

**Reused existing APIs:** `getMyClientProjects` (for project filter dropdown), existing `bids` table with pre-existing `status` and `client_response` columns.

**Proposal actions:** Accept (with optional response message, moves project to in_progress), Reject (with optional response message), View cover letter (expandable). Decided proposals show the client's response text. All actions use a `Modal` confirmation dialog.

**Security and ownership:**
- `GET /for-client`: builds an `owned_ids` list by querying `projects.client_id = user.user_id`; if `project_id` param is supplied it also verifies ownership before returning bids
- `PATCH /{id}/decision`: fetches the bid, then fetches the project and checks `client_id == user.user_id` before applying any update
- Freelancers receive 403 from both endpoints (role check on `user.role`)
- Unauthenticated requests receive 401

**Navigation:** URL `?project={id}` pre-filters to a specific project (linked from My Projects "View Proposals" button). `useSearchParams` syncs the filter to the URL and back.

**Tests:** 119/119 passing (15 new). Covers: `BidDecision` schema (valid/invalid decision values), `ClientBidView` and `ClientBidListResponse` shape, auth gates (no token → 403, invalid token → 401), regression tests for freelancer bid endpoints.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — `bids.status` already supports `accepted`/`rejected`; `client_response` column already exists in the `bids` table.

---

## Atomic Proposal Acceptance

**Files created / modified:**

| File | Change |
|---|---|
| `supabase/migration_accept_proposal.sql` | **New** — standalone migration (run in Supabase SQL editor) |
| `supabase/run_once.sql` | Appended section 8: partial unique index + `accept_proposal()` function |
| `backend/app/routers/bids.py` | `decide_on_proposal` acceptance path rewired to `supabase.rpc("accept_proposal")` |
| `backend/app/tests/test_client_proposals.py` | 11 new tests (mocked RPC) appended |

**Problems fixed:**
1. **Multiple accepts** — blocked by `ALREADY_ACCEPTED` check inside the SQL function (also re-checked under row lock)
2. **Concurrent race condition** — `SELECT ... FOR UPDATE` on the project row serialises all concurrent acceptance requests for the same project; the partial unique index `bids_one_accepted_per_project_idx` provides a final DB-level guarantee
3. **Partial write inconsistency** — accept bid + auto-reject siblings + set project `in_progress` all happen inside one PostgreSQL transaction; either all succeed or all roll back

**SQL function `accept_proposal(p_bid_id UUID, p_client_id UUID, p_response TEXT)`:**
- Validates bid exists, client owns the project, bid is pending, no existing accepted bid
- Uses `FOR UPDATE` row lock on the project to serialise concurrent requests
- Accepts target bid, bulk-rejects all other pending bids for the same project, sets project to `in_progress`
- Called via `supabase.rpc("accept_proposal", {...})` — only the rejection path still uses direct REST updates

**Partial unique index:** `bids_one_accepted_per_project_idx ON bids(project_id) WHERE status = 'accepted'` — prevents duplicate accepted bids at the DB level. The migration checks for existing duplicates and aborts with an explanatory error message if any are found.

**Tests:** 130/130 passing (11 new). Tests use `unittest.mock.MagicMock` to simulate RPC success/error responses; concurrency protection test documents that true concurrency cannot be simulated in a synchronous test runner — the `FOR UPDATE` lock + partial unique index provide the actual runtime guarantee.

**Manual SQL migration required:** Execute `supabase/migration_accept_proposal.sql` in the Supabase SQL editor. The migration is idempotent (safe to run multiple times). The live database has NOT been migrated — this must be done manually.

**No frontend changes:** `ProposalsReceived.jsx` already refreshes the full list after a decision; the page will automatically show the accepted bid and the auto-rejected siblings once the backend returns.

**Build:** `npm run build` → 0 errors.

---

## Find Freelancers — /client/freelancers

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/FindFreelancers.jsx` | New page |
| `frontend/src/pages/client/FreelancerPublicProfile.jsx` | New public profile view |
| `frontend/src/routes/AppRouter.jsx` | Routes `freelancers` and `freelancers/:freelancerId` added under `/client` |
| `frontend/src/services/freelancerDiscoveryService.js` | New — `searchFreelancers(params)` |
| `frontend/src/components/navigation/navConfig.js` | "Find Freelancers" added to hiring group |
| `backend/app/routers/client_freelancers.py` | New router — `GET /client/freelancers/` |
| `backend/app/schemas/freelancer_public.py` | New — `FreelancerPublicCard`, `FreelancerDiscoveryResponse`, `FreelancerSkillPublic` |
| `backend/app/main.py` | `client_freelancers` router imported and registered |
| `backend/app/tests/test_find_freelancers.py` | New: 11 tests |

**New backend endpoint:** `GET /api/v1/client/freelancers/`
- Auth: any authenticated user (token required, any role)
- Returns only `approval_status = 'approved'` AND `onboarding_complete = True` freelancers
- Filters: `search` (name/headline substring), `skill` (case-insensitive skill name), `experience_level` (Beginner/Intermediate/Advanced), `availability` (substring)
- Sort: `newest` (default) or `rating` (avg_rating DESC)
- Pagination: `page`, `page_size` (max 50)
- No N+1: skills fetched in a single batch query for the whole page
- Sensitive fields excluded: no email, phone, approval details, rejection reason, approved_by, is_premium internals

**Reused components:** `Badge`, `Button`, `Card`, `EmptyState`, `ErrorState`, `LoadingState`, `Pagination`, `cn` from shared UI kit.

**Freelancer profile detail (`/client/freelancers/:id`):** Calls the discovery endpoint with `page_size=50` and finds the freelancer by ID in the result set. Displays: avatar/initials, name, headline, city, avg_rating (stars), experience level, availability, budget_pref, bio, skills with levels. Includes "Post a Project" CTA. Does not expose any private fields.

**Security:** `FreelancerPublicCard` Pydantic model contains no email, phone, `approval_status`, `rejection_reason`, `approved_by`, `approved_at`, `is_premium`, or `premium_expires_at` fields. The endpoint query explicitly selects only public columns. The RLS policy "Approved profiles are public" provides an additional DB-level guard.

**Tests:** 141/141 passing (11 new). Covers: schema field safety, optional field defaults, skill shape, pagination math, auth gates (no token → 403, bad token → 401), endpoint registration, query param validation.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — queries only read existing approved rows; no schema changes needed.

**Remaining limitations:**
- `/client/freelancers/:id` fetches up to 50 freelancers to find by ID — works at current platform scale but should be replaced with a dedicated `GET /client/freelancers/{id}` endpoint as the platform grows
- `availability` and `budget_pref` are free-text strings, not structured enums — no dropdown filter for exact availability values; shown as informational text only
- No messaging or direct hire button on the profile page — these will be added in later Client Module tasks

---

## Hired Freelancers — /client/hired-freelancers

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/HiredFreelancers.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `hired-freelancers` route added under `/client` |
| `frontend/src/services/bidsService.js` | `getHiredFreelancers(params)` appended |
| `frontend/src/components/navigation/navConfig.js` | `/client/hired` stub replaced with `/client/hired-freelancers` |
| `backend/app/routers/client_hired.py` | New router — `GET /client/hired-freelancers/` |
| `backend/app/schemas/freelancer_public.py` | `HiredFreelancerItem` + `HiredFreelancerListResponse` appended |
| `backend/app/main.py` | `client_hired` router imported and registered |
| `backend/app/tests/test_hired_freelancers.py` | New: 13 tests |

**New endpoint:** `GET /api/v1/client/hired-freelancers/`
- Auth: client only (403 for freelancers; 401/403 for unauthenticated)
- Ownership: projects filtered by `client_id = user.user_id` server-side — frontend never supplies a client_id
- Returns: accepted bids only (`bids.status = 'accepted'`) on client's own projects
- Fields: `bid_id`, `agreed_amount` (= `bids.amount`, the actual proposal bid), `delivery_days`, `accepted_at` (= `bids.updated_at`, set by DB trigger), `project_id/title/status/budget/budget_min`, `freelancer_id/name/headline/avatar_url/skills`
- Filters: `search` (freelancer name or project title), `project_status`, `sort` (newest/oldest)
- Pagination + summary counts: `total_hired`, `active_count`, `completed_count`
- No N+1: skills fetched in one batch for the whole page

**Key data integrity:** `agreed_amount` = `bids.amount` (what the freelancer bid), NOT `projects.budget` (the client's posted budget range). These are explicitly separate fields in the response schema and tested.

**Security:** `HiredFreelancerItem` schema contains no email, phone, or approval fields — verified by `test_hired_item_no_sensitive_fields`.

**Tests:** 154/154 passing (13 new). Covers: schema shape, agreed_amount ≠ project_budget distinction, accepted_at optional, sensitive field exclusion, response pagination, auth gates, role gate (freelancer → 403), ownership enforcement via client_id filter, accepted-status filter, pagination math.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — queries only read existing approved rows and accepted bids; no schema changes.

**Remaining limitations:**
- "View Project" button links to `/client/projects` (the list) — a dedicated project detail page at `/client/projects/:id` is not yet built
- No real-time status updates (Supabase Realtime could be wired in a later task)

---

## Project Workspace — /client/projects/:projectId/workspace

### Inspection summary
Before building, the following existed: `milestones` table (id, project_id, title, done, position), `submissions` table (id, project_id, freelancer_id, notes, file_path, link, status), `activity_log` table, `conversations`/`messages` tables. Backend: `contracts.py` router with full freelancer workspace (`GET /contracts/`, `GET /contracts/{id}`, `POST submit`, `POST dispute`, `POST deliverable-upload-url`). Frontend: `Work.jsx` full freelancer workspace UI. What was missing: a client-facing workspace endpoint and a submission review action.

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientWorkspace.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `projects/:projectId/workspace` route added; `ClientWorkspace` imported |
| `frontend/src/services/contractsService.js` | `getClientWorkspace`, `reviewSubmission` appended |
| `frontend/src/pages/client/HiredFreelancers.jsx` | "View Project" button → `/client/projects/:id/workspace` |
| `frontend/src/pages/client/MyProjects.jsx` | "View" → "Open Workspace" for in_progress/submitted/completed projects |
| `backend/app/routers/client_hired.py` | `GET /{id}/workspace` and `POST /{id}/submissions/{sid}/review` appended |
| `backend/app/schemas/contract.py` | `ClientWorkspace` and `SubmissionReviewRequest` appended |
| `backend/app/tests/test_workspace.py` | New: 15 tests |

**New endpoints:**
- `GET /api/v1/client/hired-freelancers/{id}/workspace` — accessible to project-owning client OR accepted freelancer; returns milestones, submissions, activity, project info, freelancer public info, bid details
- `POST /api/v1/client/hired-freelancers/{id}/submissions/{sid}/review` — client only, owns project; `decision: approved → project completed`, `revision_requested → project back to in_progress`; logs activity + notifies freelancer

**Workspace tabs:** Overview (description, skills, progress bar, freelancer card), Milestones (list with done/pending status), Submissions (pending ones show Review button), Activity (chronological log with actor names).

**Security:** Client ownership verified via `client_id == user.user_id` server-side. Freelancer access verified via accepted bid. Unknown/admin roles get 403. Submission review enforces project ownership. `ClientWorkspace` schema has no email, phone, approval_status, or client_id fields (verified by test).

**Submission state transitions:** `pending → approved` (project → completed) or `pending → revision_requested` (project → in_progress). Non-pending submissions cannot be re-reviewed (422).

**Tests:** 169/169 passing (15 new). Covers: `SubmissionReviewRequest` valid/invalid decisions, `ClientWorkspace` schema shape + field safety, auth gates (no token, bad token), role gate (admin/freelancer → 403 for review), ownership verification (wrong client → 403, missing project → 404), endpoint registration.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — all tables already existed.

**Remaining limitations:**
- No real-time activity updates (Supabase Realtime could be wired in a later task)
- Messaging: `conversations` table exists but the client workspace does not yet show/link to a project-specific conversation — the freelancer messaging page uses the same conversations table so the data is there
- File upload for client: clients cannot upload files via the workspace (freelancer upload via `/contracts/{id}/deliverable-upload-url` exists; a client-side upload could be added)
- Milestone management (adding/editing milestones) not implemented — requires a new admin or client-facing endpoint

---

## Project Messaging Integration

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/components/ProjectChat.jsx` | New reusable chat panel |
| `frontend/src/pages/client/ClientWorkspace.jsx` | Messages tab added; `ProjectChat` imported; `useAuth` imported |
| `frontend/src/pages/freelancer/Work.jsx` | Messages tab added; `ProjectChat` imported; `useAuth` imported; "Message the client →" link preserved but now also the tab is available |
| `frontend/src/services/messagesService.js` | `getOrCreateProjectConversation(projectId)` appended |
| `backend/app/routers/messages.py` | `require_approved_freelancer` → `get_current_user` on all 4 existing endpoints; `_verify_participant` helper extracted; `POST /conversations/for-project/{project_id}` added |
| `backend/app/tests/test_messages.py` | Rewritten: 20 tests |

**Root fix in messages.py:** All four existing message endpoints used `require_approved_freelancer` which blocked client callers. Changed to `get_current_user` (any authenticated user) with a `_verify_participant` check that gates on `client_id == user.user_id OR freelancer_id == user.user_id`. Freelancer authorization is unchanged — an approved freelancer with a matching `freelancer_id` passes; a freelancer without a conversation row gets 403.

**New endpoint:** `POST /api/v1/messages/conversations/for-project/{project_id}` — idempotent get-or-create. Authorization: caller must be the project's `client_id` OR the freelancer with an accepted bid. Returns `ConversationItem`. Must be declared before `POST /conversations/{conversation_id}/...` to avoid route-capture conflict (same ordering rule as the bids router fix).

**ProjectChat component:** fetches conversation via `getOrCreateProjectConversation`, loads messages, subscribes to Supabase Realtime (`postgres_changes` INSERT on `messages` table), optimistic message insertion, auto-scroll, mark-read on mount. Enter sends, Shift+Enter adds newline. Prevents empty/duplicate sends. No demo data — all real API data.

**Conversation identification:** `conversations.project_id` FK. One conversation per project, enforced by the `SELECT` before `INSERT` in `get_or_create_project_conversation`.

**Tests:** 184/184 passing (20 new). Covers: schema (blank body rejected, whitespace stripped), auth gates (5 endpoints × unauthenticated + invalid token), `_verify_participant` unit tests (404/403/pass-client/pass-freelancer), `for-project` authorization (non-participant → 403, no accepted bid → 422, missing project → 404), endpoint registration.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — `conversations` and `messages` tables already existed with `project_id` FK.

---

## Client Payments & Transactions — /client/payments

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientPayments.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `payments` route added; `ClientPayments` imported |
| `frontend/src/services/clientPaymentsService.js` | New service |
| `frontend/src/components/navigation/navConfig.js` | Finance group + Payments & Transactions entry added |
| `backend/app/routers/client_payments.py` | New router (3 read-only endpoints) |
| `backend/app/schemas/transaction.py` | `TransactionItem` extended with `payer_id`, `payee_id`, `payee_name`; `PaymentSummary` added |
| `backend/app/main.py` | `client_payments` registered |
| `backend/app/tests/test_client_payments.py` | New: 14 tests |

**Existing infrastructure reused:** `transactions` table (payer_id, payee_id, project_id, amount, status, created_at, released_at), `profiles` table (freelancer name lookup), `projects` table (project title lookup).

**New endpoints (all read-only):**
- `GET /api/v1/client/payments/summary` — total_paid (released), held_in_escrow, total_refunded, transaction_count, 10 recent transactions
- `GET /api/v1/client/payments/transactions` — paginated list with status/sort filters
- `GET /api/v1/client/payments/transactions/{id}` — single transaction detail

All endpoints: client role gate + ownership enforced by `payer_id = user.user_id`.

**No payment gateway integration:** transactions table is an admin ledger. Future gateway options: JazzCash, EasyPaisa, Stripe. The page shows a prominent notice explaining this.

**Tests:** 198/198 passing (14 new). Schema, auth gates (unauthenticated/invalid/freelancer), payer_id ownership filter verification, 404 on other client's transaction, endpoint registration.

**Build:** `npm run build` → 0 errors. No DB migration required.

---

## Client Reviews & Ratings — /client/reviews

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientReviews.jsx` | New page |
| `frontend/src/routes/AppRouter.jsx` | `reviews` route added under `/client`; `ClientReviews` imported |
| `frontend/src/services/clientReviewsService.js` | New service (4 functions) |
| `frontend/src/components/navigation/navConfig.js` | "Reviews & Ratings" added to Finance group |
| `backend/app/routers/reviews.py` | 3 new client GET endpoints + POST /reviews/; _update_freelancer_avg helper |
| `backend/app/schemas/review.py` | `ReviewCreate`, `ClientReviewSummary`, `ReviewableProject` added; `ReviewItem` extended with `freelancer_id`, `freelancer_name` |
| `backend/app/tests/test_client_reviews.py` | New: 27 tests |

**Existing infrastructure reused:** `reviews` table (`project_id`, `freelancer_id`, `client_id`, `rating`, `comment`, `UNIQUE(project_id, freelancer_id)`); `bids` table (accepted bid = hired freelancer); `projects` table (completed status + client_id ownership); `profiles` table (freelancer name/avatar); `freelancer_profiles.avg_rating` (updated after each new review by `_update_freelancer_avg`). Existing freelancer `GET /reviews/summary` and `GET /reviews/` endpoints unchanged.

**New endpoints:**
- `GET /reviews/client/summary` — client only; total_submitted, avg_rating_given, freelancers_reviewed
- `GET /reviews/client/reviewable` — client only; completed projects with no review yet
- `GET /reviews/client/submitted` — client only; reviews already submitted by this client
- `POST /reviews/` — client only; creates review after verifying project ownership + completed status + accepted freelancer; updates avg_rating; returns 409 on duplicate

**Review eligibility rules (all backend-enforced):**
1. `project.status = 'completed'`
2. `project.client_id = user.user_id` (server-side ownership)
3. `freelancer_id` derived from `bids` (accepted bid) — client cannot choose an arbitrary freelancer
4. `UNIQUE(project_id, freelancer_id)` DB constraint + app-level 409 check prevents duplicates

**Rating calculation:** `_update_freelancer_avg` recomputes `AVG(rating)` from all `reviews` rows where `freelancer_id` matches and writes to `freelancer_profiles.avg_rating`. The same `avg_rating` field is used by the existing freelancer Reviews page and public profile.

**Freelancer-side integration:** Client-submitted reviews immediately appear on the existing freelancer `GET /reviews/summary` and `GET /reviews/` endpoints (same table). The `avg_rating` on `freelancer_profiles` is updated synchronously.

**Tests:** 225/225 passing (27 new). Schema validation (rating 0/6/-1/blank comment), auth gates, role gate (freelancer → 403), ownership checks (wrong client → 403, non-completed → 422, missing project → 404), duplicate rejection (409), endpoint registration, freelancer endpoint regression.

**Build:** `npm run build` → 0 errors.

**No DB migration required** — `reviews` table already existed with the correct schema.

**Remaining limitations:** No review editing or deletion (not in DB schema; would require a new endpoint + RLS policy change). No pagination on the submitted reviews list (acceptable at this platform scale).

---

## Client Notifications Module — /client/notifications

**Root fix:** All three notification endpoints (`GET /`, `POST /read-all`, `POST /{id}/read`) used `require_approved_freelancer` which blocked client callers with 403. Changed to `get_current_user` (any authenticated user). Ownership enforced by `user_id = user.user_id` on every query and update — no authorization weakening.

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientNotifications.jsx` | Rewritten — full page with real data, Realtime, client route links |
| `backend/app/routers/notifications.py` | `require_approved_freelancer` → `get_current_user`; route order fixed (read-all before /{id}/read) |
| `backend/app/routers/bids.py` | Inserts `new_proposal` notification to project's client_id on bid creation |
| `backend/app/routers/messages.py` | Inserts `new_message` notification to the other conversation participant on send |
| `backend/app/tests/test_client_notifications.py` | New: 14 tests |

**Reused:** `notifications` table (user_id, type, body, read, created_at), `notificationsService.js` (getNotifications, markNotificationRead, markAllNotificationsRead), Supabase Realtime subscription pattern.

**Client notification events:**
| Type | Trigger | Created in |
|---|---|---|
| `new_proposal` | Freelancer submits a bid | `bids.py create_bid` |
| `submission` | Freelancer submits work | `contracts.py submit_work` (pre-existing) |
| `submission_review` | Client approves/rejects | `client_hired.py review_submission` (pre-existing) |
| `new_message` | Message sent in conversation | `messages.py send_message` |

**Navigation links (client routes):**
- `new_proposal` → `/client/proposals`
- `submission` / `submission_review` → `/client/projects`
- `new_message` → `/client/messages`
- `payment` / `transaction` → `/client/payments`
- `review` → `/client/reviews`
- `dispute` → `/client/projects`

**Realtime:** Supabase `postgres_changes` INSERT subscription on `notifications` table filtered by `user_id = user.id` — new notifications appear live without page refresh.

**Tests:** 239/239 passing (14 new). Schema validation, auth gates (unauthenticated/invalid token), ownership filter verification, 404 on another user's notification, client accepted (regression fix verified), freelancer regression, route-ordering guard, notification creation source-code assertions.

**Build:** `npm run build` → 0 errors. No DB migration required.

---

## Client AI Tools — /client/ai-tools

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientAITools.jsx` | New page (3 tools) |
| `frontend/src/routes/AppRouter.jsx` | `ai-tools` route added; `ClientAITools` imported |
| `frontend/src/services/clientAiService.js` | New service (3 functions) |
| `frontend/src/components/navigation/navConfig.js` | "AI Tools" added to Finance group |
| `backend/app/routers/client_ai_tools.py` | New router (3 POST endpoints) |
| `backend/app/schemas/ai_tools.py` | New schemas (6 models) |
| `backend/app/main.py` | `client_ai_tools` registered |
| `backend/app/tests/test_client_ai_tools.py` | New: 24 tests |

**AI infrastructure finding:** No external AI provider (OpenAI, Anthropic, Gemini, etc.) is configured anywhere in this codebase. The existing freelancer `AITools.jsx` is 100% hardcoded/demo logic. The client AI tools use deterministic rule-based generation on the backend — the same approach, but server-side so credentials can be dropped in without changing the API contract.

**Tools implemented:**
1. **Project Description Generator** — takes title, category, skills, budget range, requirements → returns formatted project description with word count. Editable textarea + copy + "Use in Post a Project" link.
2. **Budget Estimator (PKR)** — takes title, category, complexity (low/medium/high), skills → returns `budget_min_pkr`/`budget_max_pkr` using category multipliers and complexity base ranges, with rationale and influencing factors. Disclaimer labels result as estimate, not guaranteed price.
3. **Skills Recommender** — takes title, description, category → returns skills classified as core/recommended/optional. Chips are selectable; selected skills can be copied or used in Post a Project.

**Security:** `_require_client()` helper called in all 3 handlers before any logic. Freelancers receive 403. Unauthenticated → 401/403. No data stored in DB.

**Tests:** 263/263 passing (24 new). Schema validation (blank/short title, invalid complexity), auth gates (unauthenticated/invalid token), role gate (freelancer → 403 on all 3 endpoints), generation logic (output shape, budget min < max for all combos, high > low, skills keyword detection), endpoint registration.

**Build:** `npm run build` → 0 errors. No DB migration required.

**Future LLM integration:** Replace `_generate_description`, `_estimate_budget`, `_recommend_skills` functions in `client_ai_tools.py` with real LLM calls. Add `OPENAI_API_KEY` (or other provider key) to `.env`. No schema, route, service, or frontend changes needed.

---

## Client Settings — /client/settings

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientSettings.jsx` | New page (4 sections) |
| `frontend/src/routes/AppRouter.jsx` | `settings` route added; `ClientSettings` imported |
| `backend/app/routers/account.py` | `GET /account/client/profile` + `PUT /account/client/profile` added; `get_current_user` imported |
| `backend/app/schemas/account.py` | `ClientProfileUpdate` + `ClientProfileResponse` appended |
| `backend/app/tests/test_client_settings.py` | New: 14 tests |

**Existing infrastructure reused:** `profiles` table (full_name, phone, city, headline, bio), `updatePassword` from `authService.js` (Supabase `auth.updateUser`), `passwordIssues` validator, `useAuth` context, shared UI components (Button, Card, cn, useToast), Toggle + SectionCard patterns from freelancer Settings page.

**New endpoints:**
- `GET /api/v1/account/client/profile` — returns client's editable fields (id, email, role, full_name, phone, city, headline, bio). No approval_status, password, or sensitive fields.
- `PUT /api/v1/account/client/profile` — updates profiles row WHERE id = user.user_id. Role/email/approval_status not in update schema. Empty-string values stripped. 422 if no updatable fields supplied.

**Settings sections:**
- **Personal Information** — full_name, email (read-only), phone, city, headline, bio. Loads from `/account/client/profile`, saves via PUT.
- **Account Security** — password change via existing `updatePassword()`; show/hide per field; `passwordIssues` validation; 2FA note.
- **Notifications** — 6 toggles (proposals, messages, submissions, reviews, payments, platform). Frontend-only; labeled as local-session preferences pending backend storage.
- **Account Management** — account status/role display, sign-out button (calls `signOut()` → redirects to `/`), account deletion notice (not implemented — noted as future).

**Security:** `role != 'client'` check on both endpoints before any DB access. Profile update always uses `WHERE id = user.user_id`. Role and email not in `ClientProfileUpdate`. Existing `PUT /account/settings` (freelancer) unchanged.

**Tests:** 277/277 passing (14 new). Schema validation, auth gates (unauthenticated/invalid token), role gate (freelancer → 403), user_id ownership filter, empty-body 422, endpoint registration, freelancer settings regression.

**Build:** `npm run build` → 0 errors. No DB migration required.

---

## Client Help & Support — /client/help

**Files created / modified:**

| File | Change |
|---|---|
| `frontend/src/pages/client/ClientHelp.jsx` | New page (4 tabs) |
| `frontend/src/routes/AppRouter.jsx` | `help` route added; `ClientHelp` imported |
| `frontend/src/services/clientSupportService.js` | New service (2 functions) |
| `backend/app/routers/complaints.py` | 2 new client endpoints; `get_current_user` imported |
| `backend/app/schemas/complaint.py` | `category` field added to `ComplaintCreate` |
| `backend/app/tests/test_client_help.py` | New: 17 tests |

**Existing infrastructure reused:** `complaints` table (user_id, project_id, subject, description, status, created_at) — no new table needed. `ComplaintCreate`/`ComplaintItem` schemas. `_enrich` helper (attaches project title).

**New endpoints:**
- `GET /api/v1/complaints/client` — client only; returns complaints WHERE user_id = user.user_id
- `POST /api/v1/complaints/client` — client only; inserts complaint with user_id from auth token; verifies project ownership if project_id supplied; category encoded as `[Category] Subject` prefix

**No DB migration required.** Category stored as a [prefix] in the subject column.

**Page tabs:**
- **FAQs** — 25 questions across 8 categories (Projects, Hiring, Proposals, Workspace, Payments, Reviews, AI Tools, Account). Searchable accordion with category filter chips.
- **Contact Support** — form with subject, category (6 options), optional project picker, description (≥20 chars). On success → switches to My Requests tab.
- **My Requests** — live list from GET /complaints/client with status badges and ticket IDs.
- **Quick Links** — 8 navigation cards to existing client pages.

**Security:** role == 'client' on both endpoints. user_id from auth token. Project ownership verified if project_id provided. Clients cannot see other clients' requests.

**Tests:** 294/294 passing (17 new). Schema validation (blank subject, short description), auth gates, role gate (freelancer → 403), user_id filter, insert payload verification, project ownership (unowned → 403, missing → 404), endpoint registration, freelancer regression.

**Build:** `npm run build` → 0 errors.
