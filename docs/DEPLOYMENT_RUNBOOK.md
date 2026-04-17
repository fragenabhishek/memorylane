# Memory Lane — Deployment Runbook

> This document covers every step to go from local development to a live production deployment, and all ongoing operational procedures.

---

## 1. Pre-Deployment Checklist

Before deploying, confirm all of the following:

- [ ] `.env.local` has real Supabase URL and anon key (not placeholder values)
- [ ] `supabase/schema.sql` has been executed in the Supabase SQL Editor
- [ ] `supabase/rls-policies.sql` has been executed in the Supabase SQL Editor
- [ ] Storage bucket named `memories` exists and is set to **public**
- [ ] `npm run build` completes with exit code 0 locally
- [ ] All pages are visually verified in the browser at `localhost:3000`
- [ ] Login flow works end-to-end (magic link received and redirects correctly)
- [ ] A test group has been created, a memory added, reactions and comments work

---

## 2. One-Time Infrastructure Setup

### 2.1 Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign in
2. Click **New project**
3. Set:
   - **Name**: `memory-lane` (or your chosen name)
   - **Database password**: generate a strong one, save it securely
   - **Region**: choose the region closest to your users
4. Wait for the project to provision (~2 minutes)

### 2.2 Run Database Schema

1. In Supabase dashboard → **SQL Editor** → **New query**
2. Paste the full contents of `supabase/schema.sql`
3. Click **Run** — confirm "Success. No rows returned"
4. Open a second query, paste the full contents of `supabase/rls-policies.sql`
5. Click **Run** — confirm "Success. No rows returned"

### 2.3 Create Storage Bucket

1. In Supabase dashboard → **Storage** → **New bucket**
2. Name: `memories`
3. Toggle: **Public bucket** → ON
4. Click **Save**

### 2.4 Enable Email Auth

1. In Supabase dashboard → **Authentication** → **Providers**
2. Confirm **Email** is enabled
3. Under **Email** settings:
   - Enable **Magic links** / OTP
   - Set **Site URL** to your production domain: `https://your-app.vercel.app`
   - Add to **Redirect URLs**: `https://your-app.vercel.app/auth/callback`

### 2.5 Get API Credentials

1. In Supabase dashboard → **Project Settings** → **API**
2. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. **Never copy the `service_role` key into the frontend**

---

## 3. Vercel Deployment

### 3.1 Connect GitHub Repository

1. Push your code to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/memory-lane.git
   git push -u origin main
   ```
2. Go to [https://vercel.com](https://vercel.com) → **Add New Project**
3. Select your GitHub repository
4. Vercel auto-detects Next.js — no framework configuration needed

### 3.2 Set Environment Variables in Vercel

1. In the Vercel project → **Settings** → **Environment Variables**
2. Add the following variables for **Production**, **Preview**, and **Development**:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGci...` |
   | `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` |

3. Click **Save**

### 3.3 Deploy

1. Click **Deploy** — Vercel runs `npm run build` and deploys
2. Watch the build log for any errors
3. Once deployed, visit `https://your-app.vercel.app`

### 3.4 Update Supabase Redirect URLs

After getting your Vercel domain:
1. Supabase → **Authentication** → **URL Configuration**
2. **Site URL**: `https://your-app.vercel.app`
3. **Redirect URLs**: add `https://your-app.vercel.app/auth/callback`

---

## 4. Custom Domain (Optional)

1. In Vercel → **Settings** → **Domains** → **Add**
2. Enter your domain (e.g. `memorylane.yourdomain.com`)
3. Add the CNAME record in your DNS provider pointing to `cname.vercel-dns.com`
4. Wait for SSL to provision (usually under 5 minutes)
5. Update Supabase → Site URL and Redirect URLs to the new domain

---

## 5. Post-Deployment Smoke Test

After every deployment, run this manual smoke test:

```
[ ] 1. Visit the landing page → hero and feature cards render correctly
[ ] 2. Click "Get started" → redirected to /login
[ ] 3. Enter a test email → "Check your email" confirmation shown
[ ] 4. Click the magic link in the email → redirected to /dashboard
[ ] 5. Create a new group → group appears on dashboard
[ ] 6. Copy the invite link → open it in an incognito window
[ ] 7. Log in with a second test email → join the group
[ ] 8. Add a memory (photo) → appears in timeline
[ ] 9. Add a reaction → reaction count updates
[ ] 10. Post a comment → comment appears in thread
[ ] 11. Open group settings → invite link shown, members listed
[ ] 12. Sign out → redirected to /login
```

---

## 6. Continuous Deployment

Once connected to GitHub, Vercel auto-deploys on every push to `main`. The workflow is:

```
Local change → git push origin main → Vercel build triggered →
Build passes → Auto-deployed to production (< 2 minutes)
```

For safer deployments:
- Push to a `dev` or feature branch first → Vercel creates a **Preview URL**
- Test on the Preview URL
- Merge to `main` → auto-deploys to production

---

## 7. Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL (safe for browser) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key (safe for browser, RLS-protected) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Full base URL for invite links (e.g. `https://your-app.vercel.app`) |

> `NEXT_PUBLIC_` prefix means the variable is bundled into the client-side JavaScript. This is safe for these values because the anon key has no elevated permissions — RLS policies control what it can access.

---

## 8. Database Migrations

When the schema changes (new columns, new tables), follow this process:

1. Write the migration SQL (additive changes only — never drop columns in production without a plan)
2. Test it locally using Supabase CLI or the SQL editor
3. Back up the database first: Supabase → **Database** → **Backups** → **Create backup**
4. Apply the migration in Supabase SQL Editor
5. Deploy the updated application code
6. Verify the app works as expected

**Never run `DROP TABLE` or `DROP COLUMN` without backing up first.**

---

## 9. Monitoring & Logs

### Application Logs
- **Vercel**: Project → **Deployments** → click a deployment → **Functions** tab for server-side errors
- **Vercel**: Project → **Logs** for real-time function logs in production

### Database Logs
- **Supabase**: Dashboard → **Database** → **Logs** — SQL query logs
- **Supabase**: Dashboard → **Authentication** → **Logs** — auth events (login attempts, magic links)

### Storage Logs
- **Supabase**: Dashboard → **Storage** — view bucket contents and usage

### Key Metrics to Watch
| Metric | Where | Alert threshold |
|---|---|---|
| Database size | Supabase → Settings → Database | > 400MB (free limit 500MB) |
| Storage size | Supabase → Storage | > 800MB (free limit 1GB) |
| Auth monthly active users | Supabase → Auth | > 45K (free limit 50K) |
| Vercel bandwidth | Vercel → Usage | > 90GB (free limit 100GB) |

---

## 10. Free Tier Limits Summary

| Service | Free Limit | Action if exceeded |
|---|---|---|
| Supabase Database | 500MB | Upgrade to Pro ($25/mo) for 8GB |
| Supabase Storage | 1GB | Upgrade to Pro, or migrate to Cloudflare R2 |
| Supabase Auth MAU | 50,000 users/month | Upgrade to Pro |
| Supabase Edge Functions | 500K invocations/month | Upgrade to Pro |
| Vercel Bandwidth | 100GB/month | Upgrade to Pro ($20/mo) |
| Vercel Deployments | Unlimited | — |

For a small group (under 100 users): **$0/month indefinitely.**

---

## 11. Rollback Procedure

If a deployment breaks production:

### Option A — Instant Vercel rollback (preferred)
1. Vercel → **Deployments** → find the last working deployment
2. Click the three-dot menu → **Promote to Production**
3. Done — live within 30 seconds, no code changes needed

### Option B — Git revert
```bash
git revert HEAD
git push origin main
```
This triggers a new deployment with the reverted code.

### Option C — Database rollback
If a schema migration caused the issue:
1. Restore from Supabase backup: **Database** → **Backups** → restore point
2. Rollback the application code (Option A or B above)

---

## 12. Security Operations

### Rotating the Supabase Anon Key
1. Supabase → **Project Settings** → **API** → **Regenerate** anon key
2. Update `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel environment variables
3. Trigger a redeploy (empty commit or Vercel redeploy button)

### Revoking a User's Access
- Via app: Group admin → Settings → remove the member
- Via Supabase: **Authentication** → **Users** → find user → **Delete user**

### Blocking Abuse
- Supabase → **Authentication** → **Users** → select user → **Ban user**
- This invalidates their session and prevents re-login

### Invite Link Rotation
If an invite link is compromised, a group admin can regenerate the invite code:
- Currently requires a direct DB update: `UPDATE groups SET invite_code = substring(gen_random_uuid()::text, 1, 8) WHERE id = 'group-id'`
- Add a "Regenerate invite link" button in the settings UI as a future improvement

---

## 13. Backup Strategy

| What | How | Frequency |
|---|---|---|
| Database | Supabase automatic daily backups (7-day retention on free tier) | Daily (automatic) |
| Database | Manual backup before any schema migration | Before each migration |
| Media files | Supabase Storage is redundant; no action needed | Automatic |
| Code | GitHub repository | On every push |
| Environment variables | Store in a password manager (1Password, Bitwarden) | On creation/rotation |

---

## 14. Local Development Setup (for new developers)

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/memory-lane.git
cd memory-lane

# 2. Install dependencies (Node 18+ required)
npm install

# 3. Set up environment variables
cp .env.local.example .env.local
# Edit .env.local with your Supabase credentials

# 4. Start the development server
npm run dev

# 5. Open http://localhost:3000
```

> Node.js 18 or higher is required. Use nvm to manage versions:
> ```
> nvm install 18
> nvm use 18
> ```

---

## 15. Dependency Updates

Keep dependencies updated to receive security patches:

```bash
# Check for outdated packages
npm outdated

# Update all packages to latest compatible versions
npm update

# Check for security vulnerabilities
npm audit

# Fix auto-fixable vulnerabilities
npm audit fix
```

Run `npm run build` after any dependency update to confirm nothing is broken before deploying.
