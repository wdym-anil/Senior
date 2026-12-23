# Senior Directory — setup guide

This is a minimal, mobile-friendly directory with:
- One shared password
- Name search, batch and place filters
- A profile for each senior
- Photo contributions from any signed-in visitor
- Private photo storage (photos are served using temporary signed links)

## What you need
Create free accounts at:
- Supabase: https://supabase.com/
- GitHub: https://github.com/
- Vercel: https://vercel.com/

Supabase's free plan currently includes a 500 MB database and 1 GB file storage, but free projects can pause after a week of inactivity. Check the current plan limits before launch.

## Step 1 — create the database
1. In Supabase, create a new project.
2. Open **SQL Editor**.
3. Open `supabase-setup.sql` from this project, copy its full contents, paste into SQL Editor and run it.
4. The script creates the tables, access policies, private photo bucket and three EXAMPLE senior records. Delete the example rows and add your actual seniors in **Table Editor → seniors**.
5. In **Authentication → Users**, add one user:
   - Email: choose an email address you control.
   - Password: choose a strong shared password and keep it private.
   - Confirm the user if Supabase asks.
6. Open `src/main.jsx` and replace `REPLACE_WITH_AN_EMAIL_YOU_CONTROL` with the exact email address you just created.
7. In **Authentication → Providers → Email**, turn off public sign-ups if that setting is available. Users should sign in only; do not distribute Supabase dashboard access.

Everyone will enter the same shared password on the website. The email is a technical login configured by the administrator; visitors only see the password field.

## Step 2 — add your Supabase keys
1. In Supabase, open **Project Settings → API** (or **Data API / API Keys**, depending on the dashboard version).
2. Copy the Project URL and the publishable key (or legacy anon key). Never use the `service_role` or secret key in a browser app.
3. Rename `.env.example` to `.env` and fill in the values:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

## Step 3 — run it locally (optional)
Install Node.js from https://nodejs.org/
Open a terminal in this folder and run:

```
npm install
npm run dev
```

Open the local address Vite prints, usually http://localhost:5173.

## Step 4 — deploy free using GitHub + Vercel
1. Create a new **private** GitHub repository and upload this project. Do not upload your `.env` file. `.env` is already ignored by Git in the recommended setup; if you create it, ensure it is not committed.
2. In Vercel, choose **Add New → Project**, import that GitHub repository.
3. In Vercel Project Settings → Environment Variables, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your publishable/anon key
4. Deploy. Vercel detects Vite automatically. The website URL will look like `your-project.vercel.app`.

If you use a GitHub repository, the source code can be private while the deployed website remains reachable at its Vercel URL.

## Step 5 — add and maintain senior records
In Supabase → Table Editor → `seniors`, add one row per senior:
- name
- place
- batch_year

Use a consistent batch-year convention (for example, admission year or graduating year). Tell users which convention you chose.

Visitors can browse and upload photos after signing in. This starter does not let visitors create or edit senior name records; the directory administrator adds those records in Supabase.

## Security and privacy notes — read before sharing
- This is a shared-password gate, not individual identity verification. Anyone who learns the password can enter; change it if it spreads.
- Keep the Supabase `service_role` / secret key private. Only the publishable/anon key belongs in the website.
- Photos are stored in a private bucket and accessed by authenticated users through temporary signed URLs.
- Anyone with access can submit a photo. Ask permission before uploading identifiable photographs.
- The shared account means uploads are not attributable to individual contributors.
- Add only information the seniors have agreed to share. Avoid phone numbers, addresses, personal IDs or other sensitive details.
- Free Supabase projects can pause after a week of inactivity and have no automatic backups on the free plan. Keep a separate copy of your senior list and photos.
