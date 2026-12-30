# SocialSpace

> Media-sharing social network built with only Node.js core modules.

**Live demo:** (https://socialspace-rpde.onrender.com)

## Features
- Register, log in and log out (salted `scrypt` password hashes)
- Text posts up to 2,000 characters
- Up to 6 image, video or audio files per post, 25 MB each
- Community feed with likes and comments
- No third-party runtime dependencies

## Tech stack
Node.js (`http`, `fs`, `crypto`) · HTML/CSS/JavaScript · JSON file storage · Render

## Project structure
```text
├── server.js      # API, uploads, static files
├── public/        # index.html, app.js, style.css
├── render.yaml
├── package.json
├── data/db.json   # created at runtime
└── uploads/       # created at runtime
```

## Run locally
Requires Node.js 18 or newer.
```bash
git clone https://github.com/bharath71000-max/SocialSpace.git
cd SocialSpace
npm install
npm start            # http://localhost:3001
```

## Environment variables

| Name | Purpose | Default |
|---|---|---|
| `PORT` | Server port | 3001 |
| `STORAGE_DIR` | Folder for `data/` and `uploads/` | Project folder |

## Deployment (Render)
- Runtime: Node · Build: `npm install` · Start: `npm start` · Health check: `/health`
- For permanent data, use a paid instance with a disk mounted at `/var/data` and set `STORAGE_DIR=/var/data`. The included `render.yaml` describes this setup (`starter` plan, 1 GB disk).
- On a free instance, leave `STORAGE_DIR` unset. Posts, accounts and uploads are lost on restart, redeploy or spin-down.

## Notes
Educational demo. Do not store sensitive or private content. All signed-in users can see each author's name and email.

## Author
Bharath Kumar · [GitHub](https://github.com/bharath71000-max) · [LinkedIn](https://linkedin.com/in/bharath-kumar-833471391)
