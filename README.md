# എൻ്റെ പാട്ടുടീച്ചർ (Ente Paattu Teacher)

Interactive Carnatic music practice studio and live Raga, Sruthi, and Thala detector in Malayalam and English. Runs completely offline as a single-file web app or as a standalone Android APK.

* **Web App:** https://cibu.github.io/ente-paattu-teacher/
* **Android App (APK, Android 8.0+):** [Download EntePaattuTeacher.apk](downloads/EntePaattuTeacher.apk)

## Features

* **234 Carnatic Ragas & Unified 4-Way Explorer:** Single Ragas workspace with all 72 Melakartas plus 162 popular Janya ragas, bilingual search (Malayalam, English, and Melakarta numbers `#1` to `#72`), inline Melakarta / sibling Janya chips, and 3-state faceted filters by note count (`4` to `8+`), same vs. different Arohanam/Avarohanam notes, monotonic vs. Vakra contour, and Swara Clock symmetry.
* **16-Swara Clock (സ്വര ചക്രം):** Single-ring circular pitch dial showing all 16 swara positions, clean straight shared segments with curved arrows for asymmetric Arohanam/Avarohanam paths, mirror axis of symmetry inside the dial when present, interactive touch/click note playback, and instant-jump live pitch tracking with cent accuracy.
* **Transport Controls & Varisai Practice:** Familiar Record, Play, Pause, and Stop controls paired with a Mic / Tab (or App) audio switcher. Stop opens the Ragas explorer by default, Play plays the selected Varisai (Arohanam and Avarohanam, Sarali 1 to 14, Janta 1 to 6, Vakra 1 to 6) across 8 synthesized instruments and voices with adjustable tempo (`0.1×` to `2.5×`), Pause freezes either recording or playback, and Record automatically opens live Raga & Thala detection.
* **Tambura Drone:** One-click Tambura with `Sa only`, `Pa · Sa`, and `Ma · Sa` tuning, automatic fade-out while singing into the microphone, and comb-notch bleed cancellation.
* **Live Song Detective (Raga, Sruthi & Thala):** Identifies scrollable shortlists of probable ragas, top characteristic signature phrases (സഞ്ചാരങ്ങൾ) relative to the active scale with tap-to-audition, tonic sruthi, and Carnatic thala (Adi, Roopaka, Misra Chapu, Khanda Chapu, Free) from Microphone, browser Tab Audio, or Android 10+ internal App Audio, with Swara Clock rotation controls (`Sa ↑` / `Sa ↓`) that filter matches to ragas matching the top frequent notes (up to 7) relative to `Sa`.
* **Interactive Guided Walkthroughs:** Built-in Kuyil mascot guide demonstrating step by step how to identify ragas while singing, identify ragas from YouTube or music apps, check vocal pitch accuracy against a chosen sruthi, and explore ragas and varisais.
* **Bilingual & Themeable:** Malayalam (default) and English switcher, plus Light and Dark themes.

## Android App

The standalone APK bundles the web app offline with zero `INTERNET` permission and adds native Android 10+ `AudioPlaybackCapture` so you can identify ragas from songs playing in other apps on your phone.

1. Download [EntePaattuTeacher.apk](downloads/EntePaattuTeacher.apk) on your Android device (Android 8.0+; App Audio capture requires Android 10+).
2. Tap the downloaded APK and allow installation from your browser if prompted.

## Repository Structure

| Path | Description |
| --- | --- |
| `index.html` | Self-contained single-file web app served via GitHub Pages |
| `downloads/EntePaattuTeacher.apk` | Prebuilt signed offline Android APK |
| `web/` | Modular HTML, CSS, i18n catalog, raga catalog, DSP/raga-detection engine, and build script |
| `android/` | Zero-dependency Android WebView + `AudioPlaybackCapture` source and SDK build script |

## Building from Source

### Rebuild the Web App

```bash
python3 web/generate_app.py
```

This generates `index.html` from the modular sources in `web/`.

### Rebuild the Android APK

Requires an Android SDK (`ANDROID_HOME` or `ANDROID_SDK_ROOT` with `build-tools` and `platforms/android-35`) and JDK 11+:

```bash
chmod +x android/tools/build_apk.sh
./android/tools/build_apk.sh
```

To sign with your own release keystore, set `KEYSTORE`, `KEYSTORE_PASS`, and `KEY_ALIAS` in the environment.

## License

MIT License (see [LICENSE](LICENSE)).
