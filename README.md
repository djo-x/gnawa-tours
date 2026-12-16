# Gnaoua Tours

Website of Gnaoua Tours, a travel agency for Sahara trips in Algeria (Djanet, Tadrart Rouge, Ihrir, Sefar), with an admin panel.

The public site follows one day: sunrise over the dunes, the trips, the story, midday, the map and the gallery, sunset reviews, the fire, then a starry night with questions, booking and footer. Each trip has its own page at `/voyages/[slug]`. Booking requests are saved in Supabase and then sent by WhatsApp.

## Tech stack

- **Framework**: Next.js 16 (App Router, TypeScript, React 19)
- **Styling**: public site in plain CSS (`src/app/(public)/site.css`, scoped under `.site`); admin in Tailwind CSS v4 and shadcn/ui
- **Database**: Supabase (PostgreSQL, Auth, Storage)
- **Fonts**: Marcellus and Albert Sans on the public site; Bodoni Moda and Space Grotesk in the admin only

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

```bash
cp .env.local.example .env.local
```

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site, e.g. `https://gnawatours.com`. Used for canonical URLs, the sitemap, JSON-LD and link previews |

Without the two Supabase variables the public site runs on the built-in content (`src/lib/default-content.json`), which is handy for design work. As soon as Supabase is configured, only the database is used: an empty or failing query shows an empty block, never sample content.

There are no notification variables any more: bookings arrive in **Admin → Réservations** and on WhatsApp.

### 3. Database (new Supabase project)

Run these files in the Supabase SQL editor, in this order:

1. `supabase/migrations/001_initial_schema.sql` to `009_notification_settings.sql`, in number order
2. `supabase/migrations/010_redesign.sql`
3. `supabase/seed_redesign.sql` (the content of the site: hero, 3 trips, 7 sections, settings)
4. `supabase/011_cleanup_after_launch.sql`

The old `seed.sql` and `seed_fr.sql` were removed: they described the previous design.

### 4. Storage

Create a public bucket called `gnawa-media` (migration `005` also sets it up). The photos of the design itself live in `public/images/desert/` and are served by the site.

### 5. Admin user

In Supabase, Authentication → Users, create a user, then log in at `/admin/login`. **Turn off public sign-ups**: every logged-in account has full admin rights.

### 6. Run

```bash
npm run dev
```

- Public site: http://localhost:3000
- Admin: http://localhost:3000/admin/login

## Going live with the redesign (existing database)

The owner does these steps; nothing here runs automatically.

1. Back up the database in Supabase.
2. Run `supabase/migrations/010_redesign.sql` in the Supabase SQL editor. It only adds or relaxes things: the current site keeps working.
3. Check the Vercel preview of the `redesign` branch. Until the seed runs, it shows the old content in the new design.
4. Merge, wait for the deployment, then run `supabase/seed_redesign.sql` **once**. Old trips and sections are hidden, not deleted, and the old content is copied to the `backup_redesign` schema. Running the seed again would overwrite later admin edits.
5. In Vercel, set `NEXT_PUBLIC_SITE_URL` to the real address. Remove `RESEND_API_KEY`, `RESEND_FROM`, `TELEGRAM_BOT_TOKEN` and `NEXT_PUBLIC_APP_URL`.
6. Run `supabase/011_cleanup_after_launch.sql` (removes the old notification and showcase settings, which were publicly readable).
7. In Supabase, Authentication: **turn off public sign-ups**. Every logged-in account has full admin rights in this project.
8. Send one test booking from a phone and find it in **Réservations**.
9. In the admin: replace the 3 sample reviews, add prices and dates, replace photos with the originals.

## Where things are edited

| On the site | In the admin |
|---|---|
| Hero title, text, button, photo (empty = animated sunrise), veil | Paramètres → Section héros |
| Site name, logo, phone, e-mail, address, WhatsApp number, Instagram, departure city | Paramètres → Paramètres du site |
| Trips, their pages, day photos and nights, lists, questions, map position | Programmes (use **Dupliquer** to start a new trip) |
| Story, Why us, Map text, Gallery, Reviews, Bivouac, Questions | Sections |
| Booking requests | Réservations |

## Project structure

```
src/
├── app/
│   ├── (public)/            # Public site: layout, home, /voyages/[slug], site.css
│   ├── admin/               # Admin pages and server actions
│   ├── api/bookings         # Booking requests (insert only, no read back)
│   ├── api/upload           # Admin uploads (logged-in users only)
│   ├── sitemap.ts, robots.ts
├── components/
│   ├── site/                # Public site components
│   ├── admin/               # Admin components
│   └── ui/                  # shadcn/ui (admin)
├── lib/
│   ├── content.ts           # Supabase reads for the public site
│   ├── default-content.json # Content used only without Supabase
│   ├── site.ts              # Prices, dates, WhatsApp, phone, slug helpers
│   ├── program-schema.ts    # Programme form validation
│   └── supabase/
├── styles/                  # Fonts
└── types/
supabase/
├── migrations/              # 001 to 010
├── seed_redesign.sql
└── 011_cleanup_after_launch.sql
design/                      # Approved mockup and its content (reference)
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run lint` | ESLint |
| `npm test` | Jest tests |
