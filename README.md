# PRYNCE BIBLE

**Read. Listen. Study. Grow.**

PRYNCE BIBLE is a free-to-use Scripture reader and mobile-first Bible study app in the Prynce ecosystem.

## Live website

https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/

## What it includes

- **Bible reader:** translation, book, chapter and verse navigation, verse search, comparison, bookmarks and reading progress.\n- **Ghana language centre:** eleven major Ghanaian Bible-language cards, in-app editions where reuse terms allow, publisher links, and a wider Ghana Scripture catalogue for additional languages and Scripture portions.
- **Free Bible editions:** the reader enables only editions with explicit public-domain status or licence terms allowing commercial use and derivatives. Each translation's own notice is displayed with the text.
- **Low-data mode:** a compact list of public-domain English editions is loaded instead of the full translation catalogue. Turn it off to browse the wider verified open catalogue.
- **Offline reading:** save individual chapters to IndexedDB. The project-owned service worker caches the app shell and individual Bible JSON responses. A complete translation download is optional and should preferably be done on Wi-Fi.
- **Audio player:** uses available chapter narration or a speech voice already installed on the device. Continuous reading can advance to the next chapter when narration ends; browser autoplay restrictions may require the first tap.
- **Inspiration:** official BibleProject video embeds paired with tappable Scripture references. PRYNCE does not re-upload those videos.
- **Private study:** SOAP notes, journal, sermon notes, prayer list, bookmarks and progress are stored locally on the device.
- **Mobile app:** Capacitor-based Android build with an installable debug APK workflow. The Ghana language centre is included in the Android bundle and offline app shell.

## Bible text source and licensing

The app uses the [Free Use Bible API](https://bible.helloao.org/docs/guide/getting-started.html), a static JSON API that does not require an API key or account. The API software is MIT-licensed, but each Bible translation has its own licence. PRYNCE filters editions using explicit public-domain or permissive reuse metadata and displays the translation's attribution/licence notice when supplied.

The app itself is free to use. Internet access may still use the visitor's mobile data for first-time loading, online chapter requests and video/audio streaming. Saved chapters can be read offline. No app can guarantee zero delay on every device or network.

## Premium digital reading experience

- Apple-inspired PRYNCE glass surfaces with a lightweight CSS-first implementation; no React migration, external font, CDN, WebGL dependency or new runtime package.
- Continuous vertical chapter reading with true scroll progress and per-chapter verse-position restoration on the same device.
- Floating listening dock and sticky reading controls designed for mobile safe areas and reduced-motion / reduced-transparency preferences.
- The simple public navigation stays focused on Read, Listen and Founder. Secondary study and discovery sections remain in the source and local data but are hidden from the primary experience.
- Founder identity, original founder portrait (reused from the existing Prynce Wix Media asset), business contact details and Gbawe Topbass address remain visible.

## Build and QA

- Android build workflow: `.github/workflows/build-android.yml`
- Live browser QA workflow: `.github/workflows/qa-live.yml`
- Playwright test: `tests/live-qa.js`

Run locally:

```bash
npm install
npm run android:sync
npm run android:build
```

The Android Actions workflow also checks JavaScript syntax, creates the Capacitor Android project and uploads an installable debug APK artifact.

## Data and privacy

Study notes, prayer intentions, bookmarks, highlights and reading progress are stored locally in the browser/app storage. They are not synced to a cloud account by this project.

## Rights and attribution

- Bible text is subject to each translation's licence and attribution notice.
- Audio remains hosted by its source provider and is streamed, not copied into the repository.
- Inspiration videos are embedded from the official publisher channel.
- Prynce branding and supplied media remain separate from the upstream Bible/API and video rights.

## Ownership

Project identity: **PRYNCE BIBLE**  
Owner: **Prince Shocker Links Enterprise**

No open-source licence is declared for the PRYNCE application source or brand assets. Do not assume that the app source, logo or supplied media may be redistributed.
