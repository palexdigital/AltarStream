# AltarStream

**One Church. One Mission. No Boundaries.**

A global Christian streaming and church-production platform — static demo site for GitHub Pages.

---

## 🚀 Deploy on GitHub Pages

1. Create a new GitHub repository (e.g. `altarstream`)
2. Upload all project files to the **root** of the `main` branch:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `studio.js`
   - `README.md`
   - `404.html`
   - `.nojekyll`
   - `assets/` folder (see `ASSET-SOURCES.md`)
3. Go to **Settings → Pages → Build and deployment → Branch: main / (root)**
4. Click **Save** — your site will be live at `https://yourusername.github.io/altarstream/`

---

## 🧪 Test Locally

Open `index.html` directly in Chrome or Edge.

> **Note:** Camera and microphone access requires a **secure context** (HTTPS or `localhost`). GitHub Pages provides HTTPS automatically. For local testing:
> - Use VS Code Live Server, or
> - Run `npx serve .` in the project folder (Node.js required), or
> - Open via `http://localhost:PORT` — camera/mic will work

---

## ✅ What Is Real vs. Simulated

| Feature | Real (works now) | Simulated (needs backend) |
|---|---|---|
| Camera via getUserMedia | ✅ Real | — |
| Screen share via getDisplayMedia | ✅ Real | — |
| Audio mixing (Web Audio API) | ✅ Real | — |
| Canvas recording (MediaRecorder) | ✅ Real download | — |
| Projector/Stage windows (window.open) | ✅ Real | — |
| BroadcastChannel sync | ✅ Real | — |
| localStorage persistence | ✅ Real | — |
| .ics calendar download | ✅ Real | — |
| Notification API reminder | ✅ Real (if permission granted) | — |
| Keyboard shortcuts | ✅ Real | — |
| Light/dark theme | ✅ Real | — |
| Live streaming to viewers | ❌ | WebRTC/HLS backend (Mux, LiveKit, AWS IVS) |
| Real accounts/authentication | ❌ | Auth provider (Firebase, Auth0, Supabase) |
| Global chat | ❌ | WebSocket server |
| Payments/giving | ❌ | Stripe, PayStack, Flutterwave |
| Email notifications | ❌ | SendGrid, Mailchimp |
| Cloud storage | ❌ | S3, Cloudflare R2, Firebase Storage |
| Analytics backend | ❌ | Plausible, PostHog, custom |

---

## 🔧 Plugging in a Real Backend

### Live Streaming
Replace the "Go Live" simulation in `studio.js` with:
1. **Mux** — Generate a live stream key via their API, push RTMP from MediaRecorder/FFmpeg
2. **LiveKit / Daily.co** — WebRTC for interactive meetings
3. **AWS IVS** — Low-latency HLS delivery
4. Set the resulting HLS URL in **Dashboard → Stream Destination** to embed it on the Watch page

### Authentication
Replace the demo sign-in in `app.js → renderSignIn()` with:
- Firebase Auth, Auth0, Supabase, or Clerk

### Database & Chat
- Replace localStorage with Firestore, Supabase, or PlanetScale
- Replace simulated chat with Firebase Realtime Database, Socket.io, or Pusher

### Payments
- Replace giving demo with Stripe Checkout, PayStack, or Flutterwave

---

## 📁 File Structure

```
altarstream/
├── index.html          # HTML shell, nav, footer, app mount point
├── styles.css          # All CSS (variables, layout, components, pages)
├── app.js              # Router, state, demo data, all public pages + dashboard
├── studio.js           # AltarStream Studio production engine
├── 404.html            # GitHub Pages 404 redirect
├── .nojekyll           # Tells GitHub Pages not to process with Jekyll
├── README.md           # This file
└── ASSET-SOURCES.md    # Asset download sources
```

---

## 🎨 Credits

- **Built by:** [paléXdigital](https://palexdigital.pages.dev/)
- **Bible verses:** King James Version (KJV) — public domain
- **Sample lyrics:** "Amazing Grace" by John Newton — public domain
- **Icons:** Custom inline SVG
- **Fonts:** Inter + Playfair Display (Google Fonts)

---

## ⚠️ Disclaimer

This is a **demonstration platform**. No real streaming, payments, or user data processing occurs. All demo data (churches, sermons, events) is fictional. This site runs entirely in the browser with no server-side components.
