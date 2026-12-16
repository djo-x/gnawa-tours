# Project overview: Gnaoua Tours

## What this project is
Gnaoua Tours is a travel agency site for Sahara trips in Algeria (Tadrart Rouge, Ihrir, Sefar).
It has a public website for visitors and an admin panel for daily work.

## Main goal
Turn visitors into booking requests: clear trip pages, then a short form that opens WhatsApp with the message ready.

## Public website
- The page travels through one day: sunrise hero, trips, story, midday, map and gallery on sand, sunset reviews, fire, then a starry night for questions, booking and footer.
- One real page per trip (`/voyages/[slug]`) with a day-by-day programme, one photo per day.
- Every text, photo, list, question, review and map point comes from Supabase and is edited in the admin.
- Booking: saved in Supabase, then WhatsApp opens with the message. No e-mail asked.
- Optional ambient music, started by the visitor only.

## Admin panel
- Programmes (with day photos, nights, lists, questions, map position, duplicate), sections, media, settings, bookings.
- Uploads go to the `gnawa-media` Supabase storage bucket.

## Data and backend
- Supabase for database, auth and storage. Schema changes are SQL migrations in `supabase/migrations/`.
- `supabase/seed_redesign.sql` holds the content of the current design.
