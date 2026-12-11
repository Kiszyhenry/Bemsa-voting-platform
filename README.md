# BEMSA Electronic Voting Platform

A secure, full-stack electronic voting platform for the **Benue Medical and Dental Students Association (BEMSA)**.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS** and **Supabase (PostgreSQL, Auth, RLS, Storage)**. Deployable on **Vercel**.

## Features

### Public / Voter
- Public landing page with BEMSA branding and invitation-code entry.
- **Guest live progress page** (`/results`) — no login required; shows aggregate results only.
- Secure code-gated voting flow (no voter account required).
- Ballot review and final confirmation before submission.
- One-time receipt/reference number after successful submission (does not reveal selections).

### Admin
- Supabase Auth admin login (`/admin/login`) with role-based access (`profiles.role`).
- Dashboard overview (candidates, codes, ballots, unused codes, election status, recent activity).
- Election management: create/edit, timeline, activate/suspend/complete, results visibility.
- Position management per election (including abstention toggle).
- Candidate management: add/edit/deactivate/delete (when safe), photo upload to Supabase Storage.
- Invitation code management: secure generation (hashed), bulk generation, one-time CSV export/copy, revoke unused codes, status tracking.
- Aggregate results dashboard with charts.
- Audit logs for administrative actions.

### Security / Integrity
- Invitation codes are generated with crypto RNG and stored as **SHA-256 hash + server-side pepper** (plaintext never stored).
- Vote submission is performed server-side via a Postgres function (`submit_ballot`) in a **single transaction** with row locking.
- Invitation code is validated, consumed, and ballot recorded atomically (prevents double voting/race reuse).
- Server-side payload validation (Zod) and DB-level validation (candidate/position/election ownership, abstention rules).
- RLS enabled on all tables. `ballot_selections` has no direct select policy (admin/public cannot read individual selections).
- Public/admin results use aggregate-only RPC (`get_election_results`).
- Admin routes protected by middleware + server-side role guard.
- Service-role key is used only in server-side code (never exposed to browser).

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js Server Actions / Route Handlers
- **Database/Auth/Storage:** Supabase (Postgres, Auth, RLS, Storage)
- **Charts:** Recharts
- **Validation:** Zod
- **Deployment:** Vercel

## Project Structure

```text
app/
  page.tsx                         # Public landing + code entry
  results/page.tsx                 # Public aggregate results (guest)
  vote/page.tsx                    # Code-gated ballot
  vote/success/page.tsx            # Receipt confirmation
  admin/login/page.tsx             # Admin login
  admin/(protected)/...            # Protected admin dashboard/pages
  actions/                         # Server actions (auth, admin, voting)
components/
  admin/ ui/ voter/ charts/
lib/
  supabase/                        # browser/server/admin/middleware clients
  auth/                            # admin guards
  voting/                          # code hashing + validation schemas
  utils/
db/migrations/
  001_schema.sql
  002_rls.sql
  003_functions.sql
public/
  bemsa-logo.jpeg                  # Official BEMSA logo (supplied)
```

## Prerequisites
- Node.js 18+ (Node 20+ recommended)
- npm
- A Supabase project
- (For deployment) GitHub + Vercel accounts

## 1. Local Setup

### Install
```bash
npm install
```

### Environment variables
Create `.env.local` (or copy from `.env.example`) and set:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co

# Preferred (Supabase API Keys tab): Publishable key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
# Legacy fallback (older projects): NEXT_PUBLIC_SUPABASE_ANON_KEY=...

# Server-only (preferred): Secret key
SUPABASE_SECRET_KEY=your-supabase-secret-key
# Legacy fallback (older projects): SUPABASE_SERVICE_ROLE_KEY=...

CODE_HASH_PEPPER=replace-with-a-long-random-secret
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Generate a pepper:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Important:** Never expose `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`) or `CODE_HASH_PEPPER` to the client. Never put secret keys in `NEXT_PUBLIC_*` variables.

## 2. Supabase Setup

### Create project
1. Create a new Supabase project.
2. In **Project Settings -> API**, copy:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) -> `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (browser/public)
   - **Secret key** (`sb_secret_...`) -> `SUPABASE_SECRET_KEY` (server-only)

   > If your Supabase project still shows legacy keys, use `anon` -> `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `service_role` -> `SUPABASE_SERVICE_ROLE_KEY` instead (the code supports both).

### Run SQL migrations (in order)
Open Supabase SQL Editor and run:
1. `db/migrations/001_schema.sql`
2. `db/migrations/002_rls.sql`
3. `db/migrations/003_functions.sql`

This creates tables, constraints, RLS policies, RPC functions (`validate_invitation_code`, `submit_ballot`, `get_election_results`, `get_admin_dashboard_stats`), and the `candidate-photos` storage bucket/policies.

### Configure Auth (Admins)
1. In Supabase **Authentication -> Providers**, ensure Email auth is enabled.
2. In **Authentication -> Users**, create an admin user (email + password).
3. In SQL Editor, insert a matching profile row (use the auth user's UUID):

```sql
insert into public.profiles (id, role, full_name)
values ('AUTH_USER_UUID_HERE', 'admin', 'BEMSA Administrator');
```

For a super admin:
```sql
insert into public.profiles (id, role, full_name)
values ('AUTH_USER_UUID_HERE', 'super_admin', 'BEMSA Super Admin');
```

### Storage (candidate photos)
The migration creates the `candidate-photos` bucket and policies. If uploads fail due to storage policy differences in your Supabase project, verify in **Storage** that:
- bucket `candidate-photos` exists
- bucket is public (for photo display)
- authenticated admins can upload/update/delete

## 3. Run Locally

```bash
npm run dev
```
Open http://localhost:3000

## 4. Build Check

```bash
npm run build
npm run start
```

## 5. How the Voting Flow Works

1. Admin creates an election, positions, and candidates.
2. Admin generates invitation codes (plaintext shown/exported once; only hash stored).
3. Voter enters code on landing page.
4. Server validates code (unused + active election + within time window) and stores a short-lived HttpOnly voting session cookie.
5. Voter selects candidates, reviews selections, confirms submission.
6. Server calls `submit_ballot` RPC (atomic transaction):
   - locks code row
   - validates election window/status
   - validates selections/ownership
   - inserts ballot + selections
   - marks code as used
7. Success page shows receipt reference only.

## 6. Privacy & Security Notes

- Ballot selections are stored in `ballot_selections` with **no invitation code/voter identity link**.
- `ballot_selections` has **no direct SELECT RLS policy**; aggregate results are exposed via RPC.
- Public results page shows aggregate totals only.
- **No guaranteed anonymity claim:** in small elections, timing or small-group results can allow inference.
- Admin audit logs record admin actions but never ballot selections.

## 7. Deploy to GitHub

```bash
git init
git add .
git commit -m "Initial BEMSA voting platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## 8. Deploy to Vercel

1. Import the GitHub repo in Vercel.
2. Framework preset: **Next.js** (auto-detected).
3. Add Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CODE_HASH_PEPPER`
   - `NEXT_PUBLIC_SITE_URL` (your Vercel URL)
4. Deploy.

After deploy:
- confirm admin login works
- run through election creation -> code generation -> vote submission -> results

## 9. Useful Admin Setup Checklist

- [ ] Supabase env vars configured
- [ ] SQL migrations run (001, 002, 003)
- [ ] Admin auth user created
- [ ] `profiles` row inserted for admin user
- [ ] Election created with positions and candidates
- [ ] Codes generated and exported
- [ ] Election set to `active` and within start/end window
- [ ] Test one full vote submission

## 10. Logo / Branding

The app uses the supplied BEMSA logo at:
- `public/bemsa-logo.jpeg`

If you want to replace it with a higher-resolution official asset, keep the same filename or update `components/ui/Brand.tsx` accordingly. Do not replace the official branding with a recreated logo.
