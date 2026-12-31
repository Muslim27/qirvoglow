#!/usr/bin/env bash
# Builds web app + Android shell into out/QirvoGlow.aab for the Play Store.
# Needs: ANDROID_HOME (SDK with build-tools + platforms/android-34),
# bundletool.jar (downloaded by the workflow), and the release keystore
# at $1 with its password as $2 and key alias as $3.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd)
SDK=${ANDROID_HOME:?ANDROID_HOME not set}
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
JAR="$SDK/platforms/android-34/android.jar"
APP="$ROOT/qirvoglow-android"
OUT="$ROOT/out"
KS=${1:?usage: build-aab.sh <keystore> <storepass> <alias>}
KS_PASS=${2:?}
KS_ALIAS=${3:?}
BUNDLETOOL=${BUNDLETOOL:-$ROOT/bundletool.jar}

rm -rf "$OUT"; mkdir -p "$OUT/assets/www" "$OUT/assets/fonts" "$OUT/classes" "$OUT/module/dex"

(cd "$ROOT/qirvoglow-build" && npm install --no-audit --no-fund && npm run build)
cp -r "$ROOT/qirvoglow-build/dist/." "$OUT/assets/www/"

if [ -f "$ROOT/old.apk" ]; then
  unzip -o -j "$ROOT/old.apk" 'assets/fonts/*' -d "$OUT/assets/fonts"
else
  echo "::warning::old.apk not found - lock screen will use the phone's default font"
fi

"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
# --proto-format: the layout bundletool's module zip expects (manifest/,
# resources.pb, res/, assets/ already placed correctly by aapt2 link).
"$BT/aapt2" link -I "$JAR" --manifest "$APP/AndroidManifest.xml" -A "$OUT/assets" \
  --proto-format --min-sdk-version 26 --target-sdk-version 36 \
  -o "$OUT/base_module.zip" "$OUT/res.zip"

javac -encoding UTF-8 -source 11 -target 11 -classpath "$JAR" -d "$OUT/classes" \
  $(find "$APP/src" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT/module/dex" \
  $(find "$OUT/classes" -name '*.class')

(cd "$OUT/module" && unzip -q -o "$OUT/base_module.zip")
mkdir -p "$OUT/module/manifest"
mv "$OUT/module/AndroidManifest.xml" "$OUT/module/manifest/AndroidManifest.xml"
mv "$OUT/module/dex" "$OUT/module/dex_tmp"
mkdir -p "$OUT/module/dex"
mv "$OUT/module/dex_tmp"/* "$OUT/module/dex/"
rmdir "$OUT/module/dex_tmp"
(cd "$OUT/module" && zip -q -r -X "$OUT/base.zip" .)

java -jar "$BUNDLETOOL" build-bundle --modules="$OUT/base.zip" --output="$OUT/QirvoGlow-unsigned.aab"

jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore "$KS" -storepass "$KS_PASS" \
  -signedjar "$OUT/QirvoGlow.aab" "$OUT/QirvoGlow-unsigned.aab" "$KS_ALIAS"

jarsigner -verify "$OUT/QirvoGlow.aab"
echo "Built $OUT/QirvoGlow.aab"
