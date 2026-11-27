# ASSET-SOURCES.md — AltarStream

> All images must be downloaded and uploaded to your GitHub repository.
> Photos must be saved as `.jpg`, the logo as `.png`.
> All paths used in the site are relative (e.g. `./assets/hero-background.jpg`).

---

## ⚠️ Important Note on Assets

AltarStream is built with **inline SVG graphics, CSS gradients and canvas** to avoid external image dependencies. This means the site works fully without any downloaded assets.

However, for a production deployment you would want real photography. The table below lists recommended royalty-free images from [Unsplash](https://unsplash.com) and [Pexels](https://pexels.com) that match the platform's aesthetic.

---

## Logo

| Filename | Format | Folder | Description |
|---|---|---|---|
| `logo.png` | PNG (transparent) | `assets/` | AltarStream logo — currently rendered as inline SVG. For a standalone PNG version, export the SVG logo from the site's HTML using a tool like [svg2png](https://svgtopng.com/) |

---

## Hero & Backgrounds

| Filename | Format | Folder | Source URL | Description |
|---|---|---|---|---|
| `hero-background.jpg` | JPG | `assets/` | https://unsplash.com/photos/people-sitting-on-chair-in-front-of-table-rH8O0FHFpfw | Church congregation worship service |
| `og-image.jpg` | JPG | `assets/` | https://unsplash.com/photos/person-holding-microphone-on-stage-JaoVGh5aJ3E | Open Graph social share image |

## Church / Content Images

| Filename | Format | Folder | Source URL | Description |
|---|---|---|---|---|
| `church-worship.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/people-raising-their-hands-in-concert-9Ar7P_VfZX0 | Worship service crowd |
| `church-preaching.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/man-in-black-suit-jacket-holding-microphone-V_D3ze4lg3Y | Preaching / speaker on stage |
| `church-interior.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/interior-of-church-xFjti9rYILo | Church interior architecture |
| `church-outdoor.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/people-standing-near-brown-concrete-building-eKpMFQWs1lg | Church exterior Africa |
| `church-bible-study.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/people-sitting-on-chairs-inside-room-hhq3UzP23B4 | Small group Bible study |
| `church-youth.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/group-of-people-raising-their-hands-IuLgi9PWETU | Youth worship service |
| `church-prayer.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/person-holding-hands-on-bible-5kJCtnHkFLM | Prayer meeting |
| `church-broadcasting.jpg` | JPG | `assets/churches/` | https://unsplash.com/photos/man-in-black-jacket-using-macbook-pro-Im7lZjxeLhg | Church broadcasting / streaming setup |

## Studio / Production Images

| Filename | Format | Folder | Source URL | Description |
|---|---|---|---|---|
| `studio-setup.jpg` | JPG | `assets/studio/` | https://unsplash.com/photos/black-and-gray-audio-mixer-console-BQ8Tr_BHERM | Audio production mixer |
| `studio-cameras.jpg` | JPG | `assets/studio/` | https://unsplash.com/photos/black-dslr-camera-mounted-on-tripod-B7K7QpUSSFM | Video production cameras |
| `studio-screen.jpg` | JPG | `assets/studio/` | https://unsplash.com/photos/turned-on-monitor-displaying-presentation-text-on-projector-screen-EhTcC9sYXsw | Church presentation screen |

## About / Team Images

| Filename | Format | Folder | Source URL | Description |
|---|---|---|---|---|
| `about-team.jpg` | JPG | `assets/` | https://unsplash.com/photos/people-sitting-down-near-table-with-assorted-laptop-computers-5fNmWej4tAA | Church production team |
| `about-mission.jpg` | JPG | `assets/` | https://unsplash.com/photos/world-globe-on-dark-background-RR3_qwBz0Vg | Global mission / world reach |

---

## Folder Structure

```
altarstream/
└── assets/
    ├── logo.png
    ├── hero-background.jpg
    ├── og-image.jpg
    ├── about-team.jpg
    ├── about-mission.jpg
    ├── churches/
    │   ├── church-worship.jpg
    │   ├── church-preaching.jpg
    │   ├── church-interior.jpg
    │   ├── church-outdoor.jpg
    │   ├── church-bible-study.jpg
    │   ├── church-youth.jpg
    │   ├── church-prayer.jpg
    │   └── church-broadcasting.jpg
    └── studio/
        ├── studio-setup.jpg
        ├── studio-cameras.jpg
        └── studio-screen.jpg
```

---

## Steps to Add Assets

1. Download each image from the source URL above (click **Download free** on Unsplash/Pexels)
2. Rename the file exactly as shown in the **Filename** column
3. Upload to your GitHub repository in the specified **Folder**
4. Update any `src` or `background-image` references in `index.html` or `styles.css` to use `./assets/filename.jpg`

---

## License

All recommended Unsplash images are licensed under the [Unsplash License](https://unsplash.com/license) — free for commercial and non-commercial use, no attribution required (though appreciated). Always verify the license of any image before using it in a production deployment.
