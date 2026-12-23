#!/usr/bin/env bash
# Builds web app + Android shell into out/QirvoGlow.apk (needs Android SDK).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd)
SDK=${ANDROID_HOME:?ANDROID_HOME not set}
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
JAR="$SDK/platforms/android-34/android.jar"
APP="$ROOT/qirvoglow-android"
OUT="$ROOT/out"
rm -rf "$OUT"; mkdir -p "$OUT/assets/www" "$OUT/assets/fonts" "$OUT/classes" "$OUT/dex"

(cd "$ROOT/qirvoglow-build" && npm install --no-audit --no-fund && npm run build)
cp -r "$ROOT/qirvoglow-build/dist/." "$OUT/assets/www/"

# Lock-screen fonts are not part of the source zip. If an earlier APK is
# placed in the repo root as old.apk, copy its fonts.
if [ -f "$ROOT/old.apk" ]; then
  unzip -o -j "$ROOT/old.apk" 'assets/fonts/*' -d "$OUT/assets/fonts"
else
  echo "::warning::old.apk not found - lock screen will use the phone's default font"
fi

"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$APP/AndroidManifest.xml" -A "$OUT/assets" \
  --min-sdk-version 26 --target-sdk-version 34 -o "$OUT/base.apk" "$OUT/res.zip"
javac -encoding UTF-8 -source 11 -target 11 -classpath "$JAR" -d "$OUT/classes" \
  $(find "$APP/src" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && zip -q "$OUT/base.apk" classes*.dex)
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"

KS="$ROOT/test.keystore"
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass android -keypass android \
  -alias qirvo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=QirvoGlow Test"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias qirvo --out "$OUT/QirvoGlow.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify "$OUT/QirvoGlow.apk"
cp "$KS" "$OUT/test.keystore"
