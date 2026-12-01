# Theatersport Scoreboard · 19.12.26

An offline scoreboard for "ungefähr daneben", with a Christmas tree that lights up and a hidden-score reveal at the end. It is plain HTML/CSS/JS with no build step.

## Deploy to GitHub Pages

**Option A, browser only (no terminal):**
1. On github.com, click **New repository**, name it `theatersport-scoreboard`, set it to **Public** and create it.
2. Click **uploading an existing file**, drag in the *contents* of this folder (`index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `README.md`, and the folders `icons/`, `fonts/`, `assets/`, `tools/`), then commit.
3. Go to **Settings → Pages → Build and deployment**, set *Source* to **Deploy from a branch** and *Branch* to `main` / `(root)`, then save.
4. After about a minute the app is live at `https://<your-user>.github.io/theatersport-scoreboard/`.

**Option B, terminal:**
```sh
cd theatersport-scoreboard
git init -b main && git add . && git commit -m "Theatersport scoreboard"
gh auth login                      # once
gh repo create theatersport-scoreboard --public --source . --push
gh api -X POST repos/{owner}/theatersport-scoreboard/pages -f "source[branch]=main" -f "source[path]=/"
```

## Install on the iPad
1. Open the Pages URL in **Safari**, wait about 5 s (the offline cache fills on the first visit), then reload once.
2. Tap **Share → Add to Home Screen** and leave **"Open as Web App"** switched on.
3. Launch it from the Home Screen. It opens without any Safari UI and works in airplane mode from then on.

The Home Screen app and a Safari tab keep **separate** scores. Always run the show from the Home Screen icon.

## TV on stage (iPad Air 4: mirroring only)
An iPad Air 4 can only **mirror** its screen to the TV. It can't use the TV as a separate second screen (that needs an M-series chip). So:
- **The audience sees everything on the iPad**: buttons, the +3 pops, toasts, Einstellungen and the *Zwischenstand*. **Don't hold *Zwischenstand* or open Einstellungen while the TV is showing the iPad.**
- **The app only runs in landscape.** If the iPad is turned to portrait, it shows "Bitte quer drehen". Turn on the iPad's rotation lock in landscape (Control Center) before the show.
- **The TV shows black bars left and right**, because the iPad screen isn't 16:9. That's normal.
- **The iPad status bar** (time, battery) also appears on the TV.
- **Connection:** USB-C to HDMI adapter, with power passthrough if possible, so the iPad charges during the show.

## Adding the logos and gloves
1. Put PNGs (transparent background, about 300 px tall) here, with exactly these names:
   - `assets/logos/zweierlei.png`
   - `assets/logos/feuer-und-flamme.png`
   - `assets/logos/ungefaehr-daneben.png`
   - `assets/gloves.png` (shown small, hanging from the header)
2. In `sw.js`, bump `const VERSION = 'v1'` to `'v2'` (use a new value on **every** change you upload).
3. Upload or push the changes, then open the app **online** twice (the first launch fetches the update, the second uses it).

Missing files are simply skipped and the name is shown as text only.

## Rehearsal mode
Open `…/theatersport-scoreboard/?demo`. It fills in random scores, and the black bar at the top offers *Neu würfeln*, *Gleichstand vorne*, *Gleichstand hinten* and *Beenden*. Demo mode uses its own storage, so it never touches the real show state.

## Operating it
- **Scoring:** tap a row = +1; buttons +2 … +5; small −1. The tree gains one light per point.
- **Undo:** the arrow under the tree (or Cmd+Z). The last 50 changes are undoable, including *Neues Spiel*, swaps, team removal and the reveal.
- **Bühnenmodus** starts automatically with the first point. Use ≡ to leave it, and **Bühne** (or the B key) to return.
- **Layout:** the tree fills the full screen height. Team cards stay slim with small type all evening; the numbers only grow after the reveal. After the reveal the +2…+5 buttons are hidden (tapping a card still adds +1; *Wieder verdecken* brings the buttons back).
- **Auflösung:** press and hold for 1.5 s. Tap the screen during the countdown to cancel. *Wieder verdecken* hides the scores again.
- **Einstellungen:** team names and colours, order, *Punkte verdecken*, *Lichter verraten nichts*, *Schnee*, countdown length, *Zwischenstand* (press and hold), *Resultat kopieren*.
- **Keyboard:** 1–4 = +1, Shift+1–4 = −1, Cmd/Ctrl+Z = undo, B = Bühnenmodus.

## Show-night checklist
- [ ] Afternoon, online: open the app from the Home Screen twice so the latest version is cached.
- [ ] Switch on airplane mode, close the app fully (swipe it away), reopen it and check that it works.
- [ ] Settings: names and colours correct, *Punkte verdecken* **on**, decide on *Lichter verraten nichts*, countdown length set.
- [ ] Rehearse once with `?demo` (in Safari), including a hold-to-reveal.
- [ ] In the Home Screen app: tap **Neues Spiel**, check that all trees are dark and every row shows "?".
- [ ] iPad: battery charged or on a cable, Auto-Lock set to **Never** (Settings → Display & Brightness) as a backup to the wake lock, brightness up, Do Not Disturb on.
- [ ] Connect the TV and check the picture from the back row. Rotation lock is on, in landscape.
- [ ] Do all setup (Einstellungen, Neues Spiel) **before** the TV is visible to the audience.
- [ ] Optional: Guided Access (Settings → Accessibility) so a stray swipe can't leave the app.
- [ ] After the show: Einstellungen → **Resultat kopieren**.

## Files
`index.html` (markup and inline SVG tree) · `styles.css` · `app.js` · `sw.js` (offline cache) · `manifest.webmanifest` · `icons/` · `fonts/` (Space Grotesk, SIL OFL, see `fonts/OFL.txt`) · `assets/` (your logos) · `tools/gen-tree.js` (one-off generator for the tree outline and the 165 light positions, not needed at runtime).
