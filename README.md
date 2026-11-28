# Hope Baptist Church - Live

A simple, real, free live-streaming website for **Hope Baptist Church** using WebRTC and PeerJS. Works on GitHub Pages with no backend server.

---

## How to Deploy on GitHub Pages

1. Create a new **Public** repository on GitHub (for example, `hope-baptist-live`).
2. Upload all files in this folder to the **root** of the `main` branch:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `404.html`
   - `.nojekyll`
   - `README.md`
3. In your GitHub repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **main** and **/ (root)**, then click **Save**.
5. Wait 1–2 minutes. Your site will be live at:
   `https://YOUR_USERNAME.github.io/YOUR_REPO/`

---

## Fixed Viewing Link

Your viewing link never changes:

```text
https://YOUR_USERNAME.github.io/YOUR_REPO/#watch
```

Share this link with your congregation. Anyone who opens it goes straight to the viewer page with no password required.

---

## How to Test

1. Open your deployed site (or a local HTTPS/localhost server) on **Device/Browser A**, click **Stream (Church Only)**, and enter the password (`hope123pta`).
2. Click **Add Camera** (or **Share Screen / Projector Slides**) so at least one source is **On Air** (green border).
3. Click **Go Live**. The preview border turns bright green.
4. On **Device/Browser B** (a phone, second laptop, or incognito window), open the fixed `#watch` link.
5. Video, audio, live viewer count, and real-time chat will connect automatically.
   - If you open `#watch` *before* clicking **Go Live**, it will wait and start automatically as soon as the stream begins.

---

## How to Change the Password and Church Name

Open `app.js` and edit the `CONFIG` object at the very top of the file:

```js
const CONFIG = {
  CHURCH_NAME: 'Hope Baptist Church',
  STREAM_PASSWORD: 'hope123pta',
  STREAM_PEER_ID: 'hope-baptist-church-live-k7q2x9',
  MAX_VIEWERS: 15,
  ...
};
```

- Change `CHURCH_NAME` to update the church name everywhere (also update `<title>` and Open Graph tags in `index.html`).
- Change `STREAM_PASSWORD` to set a new Studio password.
- Change `MAX_VIEWERS` if your internet upload speed supports more or fewer simultaneous viewers.
