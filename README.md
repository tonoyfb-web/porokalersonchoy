# পরকালের সঞ্চয় — website for GitHub Pages

- Website: `https://USERNAME.github.io/REPOSITORY/`
- Admin:   `https://USERNAME.github.io/REPOSITORY/admin/`

## Publish
1. Upload everything in this folder to the root of a public repository.
2. Settings → Pages → Source: "Deploy from a branch" → `main`, `/ (root)` → Save.

## Admin token
GitHub → your photo → Settings → Developer settings → Personal access tokens →
Fine-grained tokens → Generate new token.
- Repository access: Only select repositories → this repository
- Permissions → Repository → Contents: Read and write

Never put the token in a file or share it. If it leaks, delete it on GitHub.

## Notes
- Edits are saved in `content.json` and `uploads/`. The commit history is your backup.
- Everything in a public repository, including old versions, can be seen by anyone.
- The Facebook share preview text is in `index.html`.
