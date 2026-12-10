#!/usr/bin/env bash
# Zero-dependency build script for the offline Ente Paattu Teacher Android APK.
# Requires a standard Android SDK (ANDROID_HOME or ANDROID_SDK_ROOT) and JDK 11+.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_ROOT="$(cd "${ROOT}/.." && pwd)"

WEB_DIR="${WEB_DIR:-${REPO_ROOT}}"
APK_OUT="${APK_OUT:-${REPO_ROOT}/downloads/EntePaattuTeacher.apk}"

SDK_ROOT="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -n "${SDK_ROOT}" ]; then
  BUILD_TOOLS="$(ls -d "${SDK_ROOT}"/build-tools/* 2>/dev/null | sort -V | tail -n 1 || true)"
  PLATFORM_DIR="$(ls -d "${SDK_ROOT}"/platforms/android-* 2>/dev/null | sort -V | tail -n 1 || true)"
else
  BUILD_TOOLS=""
  PLATFORM_DIR=""
fi

AAPT2="${AAPT2:-${BUILD_TOOLS}/aapt2}"
D8="${D8:-${BUILD_TOOLS}/d8}"
ZIPALIGN="${ZIPALIGN:-${BUILD_TOOLS}/zipalign}"
APKSIGNER="${APKSIGNER:-${BUILD_TOOLS}/apksigner}"
ANDROID_JAR="${ANDROID_JAR:-${PLATFORM_DIR}/android.jar}"

for tool in "${AAPT2}" "${D8}" "${ZIPALIGN}" "${APKSIGNER}" "${ANDROID_JAR}"; do
  if [ ! -e "${tool}" ]; then
    echo "Missing Android SDK file: ${tool}" >&2
    echo "Set ANDROID_HOME (or override AAPT2, D8, ZIPALIGN, APKSIGNER, ANDROID_JAR)." >&2
    exit 1
  fi
done

BUILD="${ROOT}/build"
ASSETS="${ROOT}/assets"
KEYSTORE="${KEYSTORE:-${BUILD}/debug.keystore}"
KEYSTORE_PASS="${KEYSTORE_PASS:-android}"
KEY_ALIAS="${KEY_ALIAS:-androiddebugkey}"

rm -rf "${BUILD}"
mkdir -p "${BUILD}/gen" "${BUILD}/classes" "${BUILD}/dex" "${ASSETS}" "$(dirname "${APK_OUT}")"

echo "0/6 Syncing modular web app into assets/web/..."
rm -rf "${ASSETS}"
mkdir -p "${ASSETS}/web"
cp "${WEB_DIR}/index.html" "${ASSETS}/web/index.html"
cp -R "${WEB_DIR}/styles" "${WEB_DIR}/js" "${WEB_DIR}/models" "${WEB_DIR}/vendor" "${ASSETS}/web/"

echo "1/6 Compiling Android resources..."
"${AAPT2}" compile --dir "${ROOT}/res" -o "${BUILD}/res.zip"

echo "2/6 Linking resources and assets..."
"${AAPT2}" link \
  -o "${BUILD}/unaligned.apk" \
  -I "${ANDROID_JAR}" \
  --manifest "${ROOT}/AndroidManifest.xml" \
  -A "${ASSETS}" \
  --java "${BUILD}/gen" \
  --min-sdk-version 26 \
  --target-sdk-version 35 \
  --compile-sdk-version-code 35 \
  --compile-sdk-version-name 15 \
  --no-compile-sdk-metadata \
  "${BUILD}/res.zip"

echo "3/6 Compiling Java sources..."
javac \
  -source 8 -target 8 \
  -encoding UTF-8 \
  -Xlint:all,-deprecation,-options \
  -cp "${ANDROID_JAR}" \
  -d "${BUILD}/classes" \
  "${BUILD}/gen/in/cibu/paattuteacher/R.java" \
  "${ROOT}"/src/in/cibu/paattuteacher/*.java

echo "4/6 Converting bytecode to DEX (min-api 26)..."
"${D8}" \
  --min-api 26 \
  --release \
  --lib "${ANDROID_JAR}" \
  --output "${BUILD}/dex" \
  $(find "${BUILD}/classes" -name '*.class')

echo "5/6 Packaging classes.dex and aligning APK..."
cp "${BUILD}/unaligned.apk" "${BUILD}/packaged.apk"
(cd "${BUILD}/dex" && zip -q -u "${BUILD}/packaged.apk" classes*.dex)
"${ZIPALIGN}" -f -p 4 "${BUILD}/packaged.apk" "${BUILD}/aligned.apk"

echo "6/6 Signing APK (v1 + v2 + v3)..."
if [ ! -f "${KEYSTORE}" ]; then
  keytool -genkeypair \
    -keystore "${KEYSTORE}" \
    -storepass "${KEYSTORE_PASS}" \
    -keypass "${KEYSTORE_PASS}" \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Ente Paattu Teacher Debug, O=Ente Paattu Teacher"
fi

"${APKSIGNER}" sign \
  --ks "${KEYSTORE}" \
  --ks-pass "pass:${KEYSTORE_PASS}" \
  --key-pass "pass:${KEYSTORE_PASS}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "${APK_OUT}" \
  "${BUILD}/aligned.apk"

"${APKSIGNER}" verify --verbose "${APK_OUT}"
ls -lh "${APK_OUT}"
sha256sum "${APK_OUT}"
