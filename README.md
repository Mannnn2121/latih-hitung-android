# LatihHitung — Mental Math & Multiplication Trainer

![Platform](https://img.shields.io/badge/Android-WebView%20APK%20(~50%20KB)-2E9E5B?style=flat)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat)
![Offline](https://img.shields.io/badge/mode-100%25%20offline-1D7A85?style=flat)

**LatihHitung** *(Indonesian: "Math Drill")* is an interactive mental arithmetic and multiplication trainer for Android and web. It is packaged as a native Java Android WebView with zero heavy runtime dependencies, resulting in an offline APK of roughly **50 KB**.

> [!TIP]
> **Download Android APK:** Get `LatihHitung-v1.0.0.apk` (~50 KB) from the [latest GitHub Release](https://github.com/Mannnn2121/latih-hitung-android/releases/latest).

## Features

- **Multiplication table explorer**: Browse tables `1–20` in a grid or look up any custom number up to `999,999` (with quick chips for `25`, `50`, `100`, and `125`).
- **Timed quiz (5 modes)**: Practice multiplication (`×`), addition (`+`), subtraction (`−`), division (`÷`), or mixed problems.
- **Results chart (`chart.js`)**: Visual breakdown of answer accuracy and response time per question, with history filters.
- **Built-in mobile keypad**: Automatically switches to an on-screen numeric keypad on touchscreens and inside the Android APK so the system keyboard does not cover questions.

## Game Settings

Configured before starting a quiz (`view-setup`) plus the sound toggle in the header:

| Setting | Default | Description |
| --- | --- | --- |
| Operation mode | Multiplication (`×`) | Choose `×`, `+`, `−`, `÷`, or Mixed. |
| Number selection | Range `1–20` | Pick specific numbers, add custom numbers, or adjust `maxRange`. |
| Time limit per question | `10s` | Countdown timer per question to train speed. |
| Question count | `10` | Total number of questions per session. |
| Sound effects | On | Header toggle powered by `SoundFX` (`js/sound.js`). |
| Mobile keypad mode | Auto | Detects the Android WebView (`LatihHitungAndroid`) or touch viewport (`max-width: 780px` / `pointer: coarse`). |

<details>
<summary><strong>Project Structure</strong></summary>

```text
latih-hitung-android/
├── android/
│   ├── res/                         # Adaptive & multi-density launcher icons
│   ├── src/id/latihhitung/app/
│   │   └── MainActivity.java        # Offline native Android WebView wrapper
│   └── AndroidManifest.xml
├── js/
│   ├── app.js                       # State, view navigation, mobile keypad
│   ├── chart.js                     # Results accuracy & timing charts
│   ├── questions.js                 # Problem generator for all 5 modes
│   └── sound.js                     # Sound effects & mute toggle
├── index.html
├── styles.css
└── build-apk.ps1                    # Lightweight APK build script (no Gradle)
```

</details>

<details>
<summary><strong>Build APK from Source</strong></summary>

Requires Android SDK Platform 35, Build Tools 35.0.0, and JDK 21:

```powershell
.\build-apk.ps1
```

The script strips external font links so the APK stays 100% offline, generates multi-density launcher icons, compiles Java/DEX using `aapt2`, `javac`, and `d8`, aligns the package with `zipalign`, and signs it with `apksigner`.

The local signing keystore (`latih-hitung.keystore`) is excluded from version control.

</details>
