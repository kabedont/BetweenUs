# Between Us 🌷

A photo gallery for the people who matter most. Upload photos, add captions, and share the whole collection with a single link. No account needed to view.

- **Live demo:** https://betweenus-gallery.vercel.app
- **Sample gallery:** https://betweenus-gallery.vercel.app/gallery/db408472-7396-40ed-8930-df9cfc13c882

> **Demo note:** This project uses Supabase's Free plan, which may pause after a period of inactivity. If the demo is unavailable, the backend may need to be resumed from the Supabase dashboard.

![Gallery grid](docs/screenshots/gallery.png)

## Features

- **Upload:** add photos to a clean, responsive grid
- **Captions:** add a caption to each image
- **Lightbox:** open any photo in an interactive full-size view
- **Share links:** every gallery gets a unique URL
- **Expiring links:** choose for galleries to last 7 days, 30 days, or forever
- **No login to view:** anyone with the link can open the gallery

## Screenshots

### Lightbox
![Lightbox edit](docs/screenshots/lightbox_edit.png)
![Lightbox view](docs/screenshots/lightbox_view.png)

### Uploading photos
![Upload](docs/screenshots/share.png)

### Mobile view
<p>
    <img src="docs/screenshots/mobile_view.jpg" alt="Mobile view" width="400">
    <img src="docs/screenshots/mobile_lightbox.jpg" alt="Mobile lightbox" width="400">
</p>

## Tech Stack

- **Frontend:** React, Vite
- **Styling:** CSS
- **Database & storage:** Supabase
- **Hosting:** Vercel

## How sharing works

When you save a gallery, it's stored in Supabase under a unique ID. That ID becomes the shareable URL. When someone opens the link, the app reads the ID from the URL and fetches the matching gallery from the database.

The link is the only access control, so galleries are unlisted rather than truly private. Anyone who has the link can view it.

## Design decisions

- **Link-only access, no viewer accounts.** I wanted sharing to feel effortless. Making viewers create an account would add friction, so the app is built around links that open directly.
- **Supabase for database and image storage.** It gives me a PostgreSQL database and file storage in one service, so gallery data and uploaded images are managed together.
- **Expiring galleries.** When sharing, you can choose for a gallery to last 7 days, 30 days, or forever. I expected most people to open a link once and never come back, and Supabase's free storage is limited, so old galleries shouldn't live forever. Expiry is checked lazily: when someone opens an expired link, they see a "this moment has passed" page and the gallery's row is deleted (a row-level security policy only allows deleting rows already past their expiry). The image files aren't removed yet, and galleries nobody reopens are never cleaned up, so deleting the files and adding a scheduled cleanup job are next steps.
- **Fixing a stale closure with `useRef`.** Uploaded images are cleaned up from storage if someone leaves without sharing. My first version ran that cleanup from a `useEffect` with changing dependencies, so it kept running mid-session with stale values and deleted photos that were still in use. I fixed it by making the effect run only on unmount and storing the uploaded file paths in a `useRef`, so the cleanup always reads the latest list.

## Known limitations

- Galleries are unlisted, not private: anyone with a link can view one, and the public anon key can list the table.
- Storage policies allow public uploads and deletes on the `galleries` bucket, which is fine for a hobby project but not for sensitive content.
- Expired galleries' image files aren't deleted yet, and abandoned uploads can remain if a tab is closed before the cleanup runs.

## Running it locally

### Prerequisites
- Node.js (v18 or newer)
- A free [Supabase](https://supabase.com) project

### 1. Clone the repo
```bash
git clone https://github.com/kabedont/betweenus.git
cd betweenus
npm install
```

### 2. Set up Supabase

Create a free [Supabase](https://supabase.com) project, then:

**Create the table.** In the SQL Editor, run:

```sql
create table public.galleries (
  id uuid not null default gen_random_uuid (),
  grid_size text not null,
  image_urls text[] null,
  descriptions text[] null,
  created_at timestamp without time zone not null default now(),
  expires_at timestamp with time zone null,
  constraint galleries_pkey primary key (id)
) tablespace pg_default;
```

**Create the storage bucket.** In Storage, create a bucket named `galleries` and set it to **public**, so the image URLs can be viewed by anyone with a gallery link.

**Enable Row Level Security and add policies.** The app uses the public anon key, so allow anyone to create and read galleries, and to delete ones that have expired:

```sql
alter table public.galleries enable row level security;

create policy "Public can create galleries"
  on public.galleries for insert to public with check (true);

create policy "Public can read galleries"
  on public.galleries for select to public using (true);

create policy "Public can delete expired galleries"
  on public.galleries for delete to public
  using (expires_at is not null and expires_at < now());
```

**Add storage policies.** In Storage → Policies, for the `galleries` bucket, allow public `INSERT` (upload), `SELECT` (read), and `DELETE`:

```sql
create policy "Allow public uploads" on storage.objects
  for insert to public with check (bucket_id = 'galleries');

create policy "Allow public read" on storage.objects
  for select to public using (bucket_id = 'galleries');

create policy "Allow public delete" on storage.objects
  for delete to public using (bucket_id = 'galleries');
```

### 3. Add your environment variables
Create your `.env` from the template:

- macOS / Linux: `cp .env.example .env`
- Windows (PowerShell): `Copy-Item .env.example .env`

Then fill in:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Start the app
```bash
npm run dev
```

## AI-Assisted Development

I used AI assistants (ChatGPT and Claude) as learning and debugging partners throughout development. They helped me understand unfamiliar concepts, explore implementation approaches, and troubleshoot issues. For example, I worked through the upload-cleanup bug described above by reading console logs and learning how closures and refs behave in React, then fixed it with that guidance. I tested every change myself and debugged the results.