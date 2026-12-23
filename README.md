# পরকালের সঞ্চয় — PHP website with admin panel

No database needed. PHP 7.4 or newer.

## Important: GitHub does not run PHP
GitHub stores this code, but GitHub Pages cannot run it. To put the website online
you need PHP hosting (any cPanel host works).

## Upload to GitHub
Upload the *contents* of this folder to a new repository, including the hidden
files (`.htaccess`, `.gitignore`). Using git:

    git init
    git add .
    git commit -m "Website with admin panel"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
    git push -u origin main

## Put it online
1. Upload all files to `public_html` (or a subfolder), including hidden files.
2. Make sure the `data` and `uploads` folders are writable (755 or 775).
3. Turn on HTTPS (SSL) on your host.
4. Open `https://your-domain/admin/`.
   If `data/admin.php` is already there, log in with the temporary username
   and password you were given, then change the password. Skip step 5.
5. Otherwise open `data/setup-code.php` in the hosting File Manager, copy the code,
   and create your username and password. Do this right after uploading.

Never put `data/admin.php` on GitHub. `git` skips it automatically, but
uploading through the GitHub website does not.

## Images
Upload the logo and donation banner from the admin panel
(General → Logo, Donation → Banner). Or put them in `assets/` as
`logo.png`, `favicon.png`, `apple-touch-icon.png`, `donation-banner.webp`.

## Test on your own computer

    php -S localhost:8000

Then open http://localhost:8000 and http://localhost:8000/admin/

## Good to know
- Edits made in the admin panel are saved in `data/content.php` and `uploads/`
  on the server. They are not sent to GitHub. Back them up from the server.
- When updating the site from GitHub, do not delete those two.
- Forgot the password? Delete `data/admin.php`, then set up again.
- The `.htaccess` files work on Apache / LiteSpeed. On Nginx, block
  `/inc/` and `/data/` in the server settings and disable PHP in `/uploads/`.
- The built-in PHP test server ignores `.htaccess`; do not use it for the live site.
