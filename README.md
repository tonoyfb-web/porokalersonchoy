# পরকালের সঞ্চয় — website for GitHub Pages

- Website: `https://USERNAME.github.io/REPOSITORY/` (English: add `?lang=en`)
- Admin:   `https://USERNAME.github.io/REPOSITORY/admin/`

## Publish
1. Upload everything in this folder to the root of a public repository.
2. Settings → Pages → Source: "Deploy from a branch" → `main`, `/ (root)` → Save.

## Admin login
The first time on each device, enter a fine-grained GitHub token and choose an
admin password. After that, only the password is needed on that device. The token
is kept on the device, encrypted with the password.

Token: GitHub → Settings → Developer settings → Fine-grained tokens. Access to
this repository only, permission "Contents: Read and write". Never put it in a file.

## English text
Type English under each field in the admin panel. If left empty, the built-in
translation of the original text is used, otherwise the Bangla text is shown.

## Notes
- Edits are saved in `content.json` and `uploads/`.
- Everything in a public repository, including old versions, can be seen by anyone.
