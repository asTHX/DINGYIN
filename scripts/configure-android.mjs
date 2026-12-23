import fs from 'node:fs';
import path from 'node:path';

const androidRoot = path.resolve(process.cwd(), 'android');
const appRoot = path.join(androidRoot, 'app');
const resRoot = path.join(appRoot, 'src/main/res');

if (!fs.existsSync(appRoot)) {
  console.error('Android project directory not found. Run `npx cap add android` first.');
  process.exit(1);
}

// 1. Stamp dynamic versionCode & versionName from CI build number
const buildNumber = Math.max(1, Number.parseInt(process.env.BUILD_NUMBER || '1', 10) || 1);
const versionName = `1.0.${buildNumber}`;
const appGradlePath = path.join(appRoot, 'build.gradle');
let appGradle = fs.readFileSync(appGradlePath, 'utf8');
appGradle = appGradle
  .replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
fs.writeFileSync(appGradlePath, appGradle, 'utf8');

// 2. Lock portrait orientation on MainActivity for the mobile darkroom layout
const manifestPath = path.join(appRoot, 'src/main/AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android:screenOrientation=')) {
  manifest = manifest.replace(
    'android:name=".MainActivity"',
    'android:name=".MainActivity"\n            android:screenOrientation="portrait"'
  );
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

// 3. Configure MainActivity.java to allow seamless chapter-to-chapter WebView audio crossfades
const mainActivityPath = path.join(appRoot, 'src/main/java/app/fixer/darkroom/MainActivity.java');
if (fs.existsSync(mainActivityPath)) {
  const mainActivitySource = `package app.fixer.darkroom;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() != null) {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
            }
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');
}

// 4. Darkroom launch theme & colors (eliminates white flash before WebView paints)
const valuesDir = path.join(resRoot, 'values');
fs.mkdirSync(valuesDir, { recursive: true });

fs.writeFileSync(
  path.join(valuesDir, 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#0F1012</color>
    <color name="colorPrimaryDark">#0B0C0E</color>
    <color name="colorAccent">#C8372D</color>
    <color name="darkroom_bg">#0F1012</color>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(valuesDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:windowBackground">@color/darkroom_bg</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/darkroom_bg</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/darkroom_bg</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">@color/darkroom_bg</item>
    </style>
</resources>
`,
  'utf8'
);

// 5. Minimalist silver-gelatin darkroom adaptive launcher icon (minSdk >= 26)
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0F1012</color>
</resources>
`,
  'utf8'
);

const drawableV24Dir = path.join(resRoot, 'drawable-v24');
fs.mkdirSync(drawableV24Dir, { recursive: true });
fs.writeFileSync(
  path.join(drawableV24Dir, 'ic_launcher_foreground.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <!-- Outer silver-gelatin film frame -->
    <path
        android:pathData="M31,27 L77,27 L77,81 L31,81 Z"
        android:strokeWidth="1.6"
        android:strokeColor="#ECEEF0"
        android:fillColor="#00000000" />
    <!-- Inner contact-sheet optical reticle -->
    <path
        android:pathData="M37,33 L71,33 L71,69 L37,69 Z"
        android:strokeWidth="1.1"
        android:strokeColor="#6E7480"
        android:fillColor="#17191D" />
    <!-- Aperture ring -->
    <path
        android:pathData="M54,41 A10,10 0 1,0 54,61 A10,10 0 1,0 54,41 Z"
        android:strokeWidth="1.5"
        android:strokeColor="#ECEEF0"
        android:fillColor="#00000000" />
    <!-- Safelight red indicator dot -->
    <path
        android:pathData="M54,47.5 A3.5,3.5 0 1,0 54,54.5 A3.5,3.5 0 1,0 54,47.5 Z"
        android:fillColor="#C8372D" />
    <!-- Film edge sprocket ticks -->
    <path
        android:pathData="M37,75 L46,75 M50,75 L58,75 M62,75 L71,75"
        android:strokeWidth="1.4"
        android:strokeColor="#9399A5" />
</vector>
`,
  'utf8'
);

const anydpiDir = path.join(resRoot, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpiDir, { recursive: true });
const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

console.log(`Configured Android project for 定影 · FIXER (v${versionName}, build ${buildNumber})`);
