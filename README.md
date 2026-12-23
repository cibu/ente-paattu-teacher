# എൻ്റെ പാട്ടുടീച്ചർ (Ente Paattu Teacher)

Carnatic music practice studio and live raga, sruthi and thala detector, in Malayalam and English. It runs entirely in your browser (no audio leaves your device) or as a standalone offline Android app.

* **Web app:** https://cibu.github.io/ente-paattu-teacher/
* **Android app (APK, Android 8.0+):** [Download EntePaattuTeacher.apk](downloads/EntePaattuTeacher.apk)

## What it does

* **Swara Chakram (സ്വര ചക്രം).** One ring with all 16 swara positions. The selected raga is drawn as its own shape, with straight shared segments, curved arrows where arohanam and avarohanam differ, and the mirror axis when the raga has one. Click any swara to play the Tambura on that note alone (click again to stop). When you sing, a bead outside the ring tracks your pitch. The last few notes stay behind it as small, faint dots, each fainter than the one after, with an arc where the pitch swung (gamakam) or slid, so that fast passages can be followed.
* **Listen with Mic or Tab.** Press **Mic** to sing, or **Tab** to capture a song playing in another browser tab (in the Android app: a song playing in any other app, on Android 10+). The app lists the probable ragas with their sruthi, the signature phrases (സഞ്ചാരങ്ങൾ) it heard, and the thala. In **Auto** the dial shows the top raga found so far, for the microphone as well. Pick a raga or a sruthi and the dial stays on your choice until you tap Auto again. Rotate Sa left or right to test another tonic. **Pause** and **Reset** sit together beside the dial. If the app pauses on its own because it takes what it hears for talk or an advert, **Keep listening** overrides that until the next Reset.
* **Replay what was heard.** Every note heard since the last Reset is written in a strip under the dial, with a dot above a note of the upper octave and below a note of the lower one. Step back and forward one note at a time, play from any note, and slow the replay down to `¾×`, `½×` or `¼×` to learn a line on your instrument. The dial shows each replayed note. Replaying pauses the listening, and **Pause** resumes it.
* **234 ragas.** All 72 melakartas and 162 popular janyas, each listed with its own chakram shape. Search in Malayalam or English or by melakarta number, and filter by number of notes, same or different arohanam and avarohanam, straight or vakra order, and symmetry.
* **Varisai practice.** Arohanam and avarohanam, Sarali 1 to 14, Janta 1 to 6 and Vakra 1 to 6 for the selected raga, in 8 synthesized instruments and voices, at `0.1×` to `2.5×` speed.
* **Tambura.** One-press drone in `Sa`, `Pa · Sa` or `Ma · Sa`, which steps back while you sing into the microphone.
* **Guide.** A sparrow walks you through the five common tasks, step by step.
* **Malayalam and English, light and dark.**

Heavily orchestrated film songs are handled by a neural vocal front end (vocal separation and pitch tracking with ONNX Runtime Web, models bundled in `models/`). A lighter classic engine is used where that is not available. See [models/THIRD_PARTY_LICENSES.txt](models/THIRD_PARTY_LICENSES.txt).

## Android app

The standalone APK bundles the web app offline with zero `INTERNET` permission and adds native Android 10+ `AudioPlaybackCapture`, so you can identify ragas from songs playing in other apps on your phone.

1. Download [EntePaattuTeacher.apk](downloads/EntePaattuTeacher.apk) on your Android device (Android 8.0+; App Audio capture requires Android 10+).
2. Tap the downloaded APK and allow installation from your browser if prompted.

## Repository structure

| Path | Description |
| --- | --- |
| `index.html`, `styles/`, `js/` | The web app served by GitHub Pages (generated from `web/`) |
| `models/`, `vendor/ort/` | Bundled neural models and ONNX Runtime Web |
| `downloads/EntePaattuTeacher.apk` | Prebuilt signed offline Android APK |
| `web/` | Sources: HTML body, stylesheet, i18n catalog, raga catalog, detection engine and the build script |
| `android/` | Zero-dependency Android WebView + `AudioPlaybackCapture` source and SDK build script |

## Building from source

### Rebuild the web app

```bash
python3 web/generate_app.py
```

This regenerates `index.html`, `styles/app.css` and `js/*.js` from the sources in `web/`. To write one self-contained HTML file instead (classic engine only), run `PAATTU_OUT=ente_paattu_teacher.html python3 web/generate_app.py`.

### Rebuild the Android APK

Requires an Android SDK (`ANDROID_HOME` or `ANDROID_SDK_ROOT` with `build-tools` and `platforms/android-35`) and JDK 11+:

```bash
chmod +x android/tools/build_apk.sh
./android/tools/build_apk.sh
```

To sign with your own release keystore, set `KEYSTORE`, `KEYSTORE_PASS`, and `KEY_ALIAS` in the environment.

## License

MIT License (see [LICENSE](LICENSE)).
