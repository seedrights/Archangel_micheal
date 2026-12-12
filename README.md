# Archangel Michael

Run `npm ci` and `npm run dev` to open the journey. The payment admin is at `/admin`. For static hosting, configure the host to serve `index.html` at that route.

## Configure Supabase

1. Apply the SQL migration in `supabase/migrations` to project `usyrxbctkphjnlckucse`.
2. The production build uses the project URL and browser publishable key in `.env.production`. For local development, copy `.env.example` to `.env.local` and set the same publishable key. Never place a secret or service-role key in frontend environment variables.
3. Create the administrator's email/password account in Supabase Authentication. Add its user UUID to `public.protection_admins` from the SQL editor:

   ```sql
   insert into public.protection_admins (user_id)
   values ('<auth-user-uuid>')
   on conflict do nothing;
   ```

Selecting a protection plan opens its Whop checkout in a new tab. This direct checkout flow does not create a pending request in the admin portal; verify purchases in Whop.
