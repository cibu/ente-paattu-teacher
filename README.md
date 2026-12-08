# എൻ്റെ പാട്ടുടീച്ചർ (Ente Paattu Teacher)

Interactive Carnatic music practice studio and live Raga, Sruthi, and Thala detector in Malayalam and English. Runs completely offline as a single-file web app or as a standalone Android APK.

* **Web App:** https://cibu.github.io/ente-paattu-teacher/
* **Android App (APK, Android 8.0+):** [Download EntePaattuTeacher.apk](downloads/EntePaattuTeacher.apk)

## Features

* **234 Carnatic Ragas:** All 72 Melakartas plus 162 popular Janya ragas with bilingual search (Malayalam, English, and Melakarta numbers `#1` to `#72`) and inline Melakarta / sibling Janya navigation.
* **16-Swara Clock (സ്വര ചക്രം):** Circular pitch dial showing all 16 swara positions, arohanam/avarohanam geometry, interactive touch/click note playback, and live vocal pitch tracking.
* **Varisai Practice:** Arohanam and Avarohanam, Sarali Varisai 1 to 14, Janta Varisai 1 to 6, and Vakra Varisai 1 to 6 across 8 synthesized instruments and voices (Harmonium, Piano, Violin, Guitar, Flute, Veena, Male Voice, Female Voice) with adjustable tempo (`0.1×` to `2.5×`).
* **Tambura Drone:** One-click Tambura with `Sa only`, `Pa · Sa`, and `Ma · Sa` tuning, automatic fade-out while singing into the microphone, and comb-notch bleed cancellation.
* **Live Song Detective (Raga, Sruthi & Thala):** Identifies candidate ragas, tonic sruthi, and Carnatic thala (Adi, Roopaka, Misra Chapu, Khanda Chapu, Free) from Microphone, browser Tab Audio, or Android 10+ internal App Audio (music playing in YouTube or other apps).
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
