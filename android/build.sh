#!/usr/bin/env bash
# Compila el APK sin Gradle, solo con las herramientas del SDK de Android.
# Variables: ANDROID_HOME, KS (ruta del almacén de claves), KS_PASS, VC (versionCode), VN (versionName)
set -euo pipefail
API=34
BT="$ANDROID_HOME/build-tools/34.0.0"
JAR="$ANDROID_HOME/platforms/android-$API/android.jar"
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/obj
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml -R build/res.zip \
  --min-sdk-version 24 --target-sdk-version $API --version-code "${VC:-1}" --version-name "${VN:-1.0}"
javac -source 8 -target 8 -nowarn -encoding UTF-8 -classpath "$JAR" -d build/obj $(find src -name '*.java')
"$BT/d8" --release --lib "$JAR" --min-api 24 --output build $(find build/obj -name '*.class')
(cd build && zip -q base.apk classes.dex)
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-pass env:KS_PASS --out build/zorrodemoniometro.apk build/aligned.apk
"$BT/apksigner" verify build/zorrodemoniometro.apk
ls -l build/zorrodemoniometro.apk
