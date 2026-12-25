# Salon super admin

One private login to manage every salon: see their totals, pause a site, and turn features on or off.
Each salon keeps its own site, hosting and database. This project talks to them over a private
connection and only ever receives totals, never client names, emails or bookings.

## What it does

- **Dashboard:** money and appointments over 12 months, each salon compared, and what needs attention.
  A salon needs the newest version of its site for the 12-month charts.
- **Salons:** a board sorted into live, paused, can’t reach and not connected, plus a page for each salon.
- **Add a salon:** makes the key that connects it.
- **Pause or reopen a site**, with an optional note only the owner sees.
- **Features:** turn the shop, coupons, waitlist, reports or team on or off, for one salon or all.
- **Remove a salon** from the list. Its site is untouched, and it can be restored.
- **Activity:** everything done here, with Undo for 24 hours.

It does not push new versions of the salon site, bill salons, or create their hosting.

## Put it online (Namecheap cPanel)

Use its own subdomain, such as `admin.yourdomain.com`, and its own database.

1. **Database:** in cPanel, create a MySQL database and user, then import `db/schema.sql` with phpMyAdmin.
2. **Build:** run `npm run package`. It makes `deploy/super-admin.zip`.
3. **App:** in cPanel, open Setup Node.js App and create an app on the subdomain, with Node 20 or newer
   and `server.js` as the startup file. Upload the zip into the app's folder and extract it.
4. **Settings:** add the variables from `.env.example` there. Make each secret with
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, a different one each time.
5. Start the app, open `/setup`, and create your login with the `SETUP_CODE`. The page then closes for good.
6. In Settings, turn on two-step login and save the backup codes.

**Keep a copy of `ENCRYPTION_KEY` in your password manager.** It locks the salons' keys. If it's lost,
make each salon a new key.

## Connect a salon

1. The salon's site must be online with `db/platform.sql` imported into its database.
2. Here, choose **Add salon** and enter its name and address.
3. Copy the key, set it as `PLATFORM_KEY` in the salon's Node.js app, and restart that app.
4. Choose **Check connection**.

To change a key later, choose **Replace key** on the salon's page. The old one works until the new one does.

## If you're locked out

- **Lost phone:** log in with a backup code.
- **Lost password, or no codes left:** in phpMyAdmin, delete the one row in this project's `user` table, then
  open `/setup` again. Salons and activity are kept.

## On this computer

`npm run dev` opens it at http://localhost:3200, using `.env.local`. The test login is in
`TEST-ACCOUNT.local.md`. Neither file is ever put in the upload.
