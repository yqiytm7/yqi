// "YQI Test": the same Android app, but it opens /staging and installs beside the real one (own id, own name). Nothing of the real app changes.
// Run in CI after android-app/patch.js (see .github/workflows/apk-test.yml). Change this file to build it again.  build: 1
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '..', 'android-app', 'android', 'app'), M = path.join(A, 'src', 'main'), ID = 'com.yunustextile.yqi.test';
const ed = (f, L) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of L) { if (!(a instanceof RegExp ? a.test(s) : s.includes(a))) throw new Error('not found in ' + f + ': ' + a); s = s.replace(a, b); } fs.writeFileSync(f, s); };
const run = +(process.env.GITHUB_RUN_NUMBER || 1);
ed(path.join(A, 'build.gradle'), [[/applicationId\s+"[^"]*"/, 'applicationId "' + ID + '"'], [/versionCode\s+\d+/, 'versionCode ' + (100000 + run)], [/versionName\s+"[^"]*"/, 'versionName "Test ' + run + '"']]);
ed(path.join(A, 'google-services.json'), [[/"package_name"\s*:\s*"com\.yunustextile\.yqi"/g, '"package_name": "' + ID + '"']]);
ed(path.join(M, 'res', 'values', 'strings.xml'), [[/(<string name="app_name">)[^<]*/, '$1YQI Test'], [/(<string name="title_activity_main">)[^<]*/, '$1YQI Test']]);
const cf = path.join(M, 'assets', 'capacitor.config.json'), c = JSON.parse(fs.readFileSync(cf, 'utf8')); c.appName = 'YQI Test'; c.server.url = 'https://yqi-app.pages.dev/staging'; c.server.allowNavigation = ['yqi-app.pages.dev', ...c.server.allowNavigation]; fs.writeFileSync(cf, JSON.stringify(c, null, 1));
// the page may close the app (a QC who is not in the list)
ed(path.join(M, 'java', 'com', 'yunustextile', 'yqi', 'YqNativePlugin.java'), [['    // ---------- app version + one-tap update ----------', '    // ---------- close the app ----------\n    @PluginMethod\n    public void exit(PluginCall call) {\n        call.resolve();\n        getActivity().runOnUiThread(() -> getActivity().finishAndRemoveTask());\n    }\n\n    // ---------- app version + one-tap update ----------'], ['o.put("bio", bioOk());', 'o.put("bio", bioOk());\n        o.put("exit", true);']]);
console.log('YQI Test ' + run + ' ready');
