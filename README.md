# SocialSpace – Media Sharing Edition

A runnable Node.js full-stack social media demo with image, video and audio attachments.

## Features
- Register and log in; passwords are salted and hashed with Node.js `scrypt`
- Create text posts or posts containing up to 6 image, audio or video files
- Preview selected file names before publishing
- View uploaded images, play videos and play audio in the feed
- Like posts and add comments
- Persistent JSON data in `data/db.json`; uploaded files in `uploads/`

## Requirements and run
Node.js 18+ is required. No third-party npm packages are needed.

```powershell
npm.cmd install
npm.cmd start
```

Open http://localhost:3001.

If port 3001 is busy:
```powershell
$env:PORT=3004
npm.cmd start
```

## Upload limits and formats
Maximum 6 attachments per post, 25 MB per file. Supported MIME types include JPEG, PNG, GIF, WebP; MP4, WebM, OGG, QuickTime; MP3, WAV, OGG, WebM, AAC and MP4 audio. Actual playback depends on the browser's codec support.

## Deploy to Render

1. Push this project to a GitHub repository.
2. In Render, choose **New + → Web Service** and connect that repository.
3. Use these settings:
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Health check path:** `/health`
4. Add an environment variable: `STORAGE_DIR=/var/data`.
5. Add a persistent disk to the service with mount path `/var/data` and a size that suits your uploads. Persistent disks are a paid Render feature.
6. Deploy. Your app will be available at the Render URL.

The app listens on Render's `PORT` environment variable automatically. The persistent disk stores both the JSON database and uploaded media under `/var/data`. Do not use the free ephemeral filesystem if you need uploads and accounts to survive redeploys.

## Important
This is an educational local demo, not a production-ready social network. The JSON store and in-memory sessions are not designed for concurrent production traffic. Before public deployment, add a production database, durable sessions, CSRF protection, rate limiting, moderation, malware scanning, storage quotas and access controls. Back up both `data/` and `uploads/`.
