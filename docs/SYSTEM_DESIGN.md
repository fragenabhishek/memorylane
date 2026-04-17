# Memory Lane — System Design Document

## 1. Overview

Memory Lane is a private, group-scoped web application that allows invited members to contribute shared memories (photos, stories, notes, milestones) to a living, always-on timeline. Groups are invite-only; all data access is enforced at the database layer using Row Level Security.

---

## 2. Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    User's Browser                        │
│  Next.js React App (Client Components + Server Actions)  │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS
          ┌────────────▼────────────┐
          │     Vercel Edge          │  (Proxy / Middleware)
          │  proxy.ts runs on every  │  Auth check + session
          │  request before routing  │  refresh
          └────────────┬────────────┘
                       │
          ┌────────────▼────────────┐
          │   Next.js Server Pages   │  (Server Components)
          │  /dashboard, /groups/... │  Render HTML + fetch data
          └──────┬──────────┬───────┘
                 │          │
     ┌───────────▼──┐  ┌────▼──────────────┐
     │  Supabase    │  │  Supabase Storage  │
     │  PostgreSQL  │  │  (photos/media)    │
     │  + Auth      │  │  Bucket: memories  │
     │  + RLS       │  └────────────────────┘
     └──────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack) | Full-stack React framework |
| Language | TypeScript | Type safety across the codebase |
| Styling | Tailwind CSS v4 | Utility-first responsive UI |
| Icons | Lucide React | Consistent icon set |
| Dates | date-fns | Date formatting and comparison |
| Auth | Supabase Auth (Magic Link / OTP) | Passwordless email login |
| Database | Supabase PostgreSQL | Relational data with RLS |
| Storage | Supabase Storage | Photo and media uploads |
| Hosting | Vercel (Hobby / Pro) | Edge deployment, CI/CD from GitHub |
| Backend | Supabase Cloud | Fully managed, no servers to run |

---

## 4. Data Model

### 4.1 Entity Relationship

```
users
  id (PK, FK → auth.users)
  display_name
  avatar_url
  joined_at

groups
  id (PK)
  name
  description
  cover_photo_url
  invite_code (unique, 8-char)
  created_by (FK → users)
  created_at

group_members
  group_id (FK → groups)     ─┐ composite PK
  user_id  (FK → users)      ─┘
  role  [ admin | member | viewer ]
  joined_at

memories
  id (PK)
  group_id  (FK → groups)
  author_id (FK → users)
  type  [ photo | story | note | milestone ]
  title
  body
  media_url
  memory_date  ← when it happened (can differ from posted_at)
  posted_at    ← when it was submitted

memory_tags
  memory_id      (FK → memories)  ─┐ composite PK
  tagged_user_id (FK → users)     ─┘

reactions
  id (PK)
  memory_id (FK → memories)
  user_id   (FK → users)
  emoji
  UNIQUE (memory_id, user_id, emoji)

comments
  id (PK)
  memory_id  (FK → memories)
  author_id  (FK → users)
  body
  created_at
```

### 4.2 Key Design Decision: memory_date vs posted_at

`memory_date` records *when an event happened* (e.g. 2019-06-15).
`posted_at` records *when the user posted it* (e.g. today).
This decoupling enables:
- Retroactive contributions (post a memory from 5 years ago today)
- Timeline sorted by actual event date
- "On This Day" feature matching by month-day across years

---

## 5. Authentication Flow

```
User enters email
       │
       ▼
Supabase sends Magic Link email
       │
User clicks link → /auth/callback?code=xxx
       │
       ▼
Route Handler exchanges code for session
       │
       ▼
Session stored in HTTP-only cookies (managed by @supabase/ssr)
       │
       ▼
proxy.ts refreshes session on every request
       │
       ▼
User redirected to /dashboard
```

- No passwords stored anywhere
- Sessions are JWT-based, stored in secure cookies
- `proxy.ts` (Next.js proxy/middleware) runs at the edge on every request, refreshes the token, and redirects unauthenticated users to `/login`

---

## 6. Access Control (Row Level Security)

All access control is enforced in the database, not in application code. Even if application code has a bug, the database will never return data from a group the user is not a member of.

### Key RLS Helper Functions
```sql
-- Returns true if the current user is a member of the given group
is_group_member(group_id uuid) → boolean

-- Returns true if the current user is an admin of the given group
is_group_admin(group_id uuid) → boolean
```

### Policy Summary

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| users | Fellow group members | — | Own row only | — |
| groups | Group members | Auth users (own) | Admins | Admins |
| group_members | Group members | Auth users (own row) | Admins | Admins + self |
| memories | Group members | Group members (own) | Author + Admins | Author + Admins |
| memory_tags | Group members | Memory author | — | Memory author |
| reactions | Group members | Group members (own) | — | Own only |
| comments | Group members | Group members (own) | — | Author only |

---

## 7. File Structure

```
memory-lane/
├── src/
│   ├── proxy.ts                    ← Next.js proxy (middleware) — auth guard
│   ├── app/
│   │   ├── layout.tsx              ← Root layout, font, metadata
│   │   ├── globals.css             ← Global styles (Tailwind import)
│   │   ├── page.tsx                ← Landing page (public)
│   │   ├── login/page.tsx          ← Magic link login (public)
│   │   ├── auth/callback/route.ts  ← OAuth code exchange
│   │   ├── dashboard/page.tsx      ← User's groups overview
│   │   ├── groups/
│   │   │   ├── new/page.tsx        ← Create group
│   │   │   └── [id]/
│   │   │       ├── page.tsx        ← Group memory timeline
│   │   │       ├── settings/       ← Group admin settings
│   │   │       └── memories/
│   │   │           ├── new/        ← Add memory form
│   │   │           └── [mid]/      ← Memory detail + comments
│   │   └── join/[code]/page.tsx    ← Join via invite link
│   ├── components/
│   │   ├── NavBar.tsx              ← Top navigation bar
│   │   ├── GroupCard.tsx           ← Group preview card
│   │   ├── MemoryCard.tsx          ← Timeline memory card + reactions
│   │   ├── NewMemoryForm.tsx       ← Multi-type memory creation form
│   │   ├── NewGroupForm.tsx        ← Group creation form
│   │   ├── CommentSection.tsx      ← Threaded comments
│   │   ├── OnThisDay.tsx           ← "On This Day" banner
│   │   ├── InviteCopyButton.tsx    ← Clipboard copy invite URL
│   │   ├── JoinGroupClient.tsx     ← Join group confirmation UI
│   │   ├── GroupSettingsClient.tsx ← Admin settings + member management
│   │   └── SetupRequired.tsx       ← Shown when env vars missing
│   └── lib/
│       ├── types.ts                ← All TypeScript interfaces
│       └── supabase/
│           ├── client.ts           ← Browser-side Supabase client
│           ├── server.ts           ← Server-side Supabase client
│           └── middleware.ts       ← Proxy session refresh logic
├── supabase/
│   ├── schema.sql                  ← Full database schema + triggers
│   └── rls-policies.sql            ← All Row Level Security policies
└── docs/
    ├── SYSTEM_DESIGN.md            ← This file
    └── DEPLOYMENT_RUNBOOK.md       ← Deployment operations guide
```

---

## 8. Page Rendering Strategy

| Route | Rendering | Reason |
|---|---|---|
| `/` | Static (SSG) | No auth required, never changes |
| `/login` | Static (SSG) | No auth required, pure client form |
| `/auth/callback` | Dynamic (SSR) | Exchanges auth code at request time |
| `/dashboard` | Dynamic (SSR) | User-specific, requires auth |
| `/groups/[id]` | Dynamic (SSR) | Group-specific, RLS-filtered data |
| `/groups/[id]/memories/new` | Dynamic (SSR) | Auth + group membership check |
| `/groups/[id]/memories/[mid]` | Dynamic (SSR) | Auth + memory access check |
| `/groups/[id]/settings` | Dynamic (SSR) | Admin-only, requires role check |
| `/join/[code]` | Dynamic (SSR) | Invite code lookup + session check |

All dynamic pages are marked `export const dynamic = 'force-dynamic'` to prevent build-time pre-rendering.

---

## 9. Media Upload Flow

```
User selects photo in NewMemoryForm
        │
        ▼
Browser reads file into File object
        │
        ▼
supabase.storage.from('memories').upload(path, file)
  path format: {group_id}/{timestamp}.{ext}
        │
        ▼
Supabase Storage returns public URL
        │
        ▼
URL saved to memories.media_url column
        │
        ▼
MemoryCard renders <img src={memory.media_url} />
```

The storage bucket is set to **public** so images are served directly without signed URL overhead. For private media in future, switch to signed URLs via `storage.from('memories').createSignedUrl(path, 3600)`.

---

## 10. On This Day Feature

Implemented as a server-side query on the group timeline page:

```sql
SELECT * FROM memories
WHERE group_id = $1
  AND memory_date LIKE '%-MM-DD'   -- matches today's month-day
  AND memory_date < current_date   -- excludes today itself
LIMIT 3
```

This surfaces up to 3 memories from past years that happened on today's date. Displayed as a banner above the main feed when matches exist.

---

## 11. Scalability Notes (Future)

| Concern | Current approach | Future approach |
|---|---|---|
| Media storage | Supabase Storage (1GB free) | Cloudflare R2 ($0.015/GB) |
| Large groups | RLS-filtered queries | Add pagination + cursor-based loading |
| Email notifications | Not implemented | Supabase Edge Function cron (daily digest) |
| Search | Not implemented | Supabase full-text search (`to_tsvector`) |
| Real-time updates | Not implemented | Supabase Realtime subscriptions |
| Analytics | Not implemented | Plausible or Vercel Analytics (free tier) |

---

## 12. Security Considerations

- All auth sessions use HTTP-only cookies (not localStorage) — immune to XSS token theft
- Row Level Security is the authoritative access layer; app-level checks are defence-in-depth
- Invite codes are 8-character random UUIDs — brute-force infeasible
- No admin panel with elevated Supabase `service_role` key is exposed to the frontend
- The `anon` key exposed to the browser can only perform operations permitted by RLS policies
- Media paths include `group_id` prefix — cross-group path guessing is prevented by RLS on the database, not just storage
