package com.seacat.dandab;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.os.Build;
import android.os.Environment;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.SharedPreferences;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * 단답카드 앱: 단답카드 웹앱을 주소창 없이 띄워요.
 * 맨 위(상단 시계 바로 아래)에 앱 이름·버전과 [홈] [🔄 업데이트] 버튼 줄이 있어요.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://aa7230-max.github.io/dandab-card/";
    static final String HOST = "aa7230-max.github.io";
    static final int BAR = 0xFF1C1640;   // 남색 바
    static final int PICK = 41;
    static final int RESTORE = 42;
    static final String BACKUP_NAME = "dandab-backup.json";
    /** 백업에서 빼는 값: 서버 주소·열쇠 같은 연결 설정 (기기마다 다시 넣어요) */
    static final String SKIP_RE = "^(dandab-grum-v1(-bak)?|dandab-ollama)$|token|secret|passw|auth";

    private WebView wv;
    private FrameLayout holder;
    private View aiLayer;
    private WebView aiView;
    private TextView title;
    private String ver = "";
    private boolean refreshing = false;
    private int code = 0;
    private long dlId = -1;
    private volatile String curHost = "";
    private SharedPreferences prefs;
    static final String RELEASE_API = "https://api.github.com/repos/aa7230-max/dandab-card/releases/tags/app-latest";
    static final String APK_URL = "https://github.com/aa7230-max/dandab-card/releases/download/app-latest/dandab-card.apk";
    private ValueCallback<Uri[]> pickCb;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(BAR);
        prefs = getSharedPreferences("dandab", MODE_PRIVATE);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(topBar(), new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        wv = new WebView(this);
        holder = new FrameLayout(this);
        holder.addView(wv, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(holder, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true);
        wv.addJavascriptInterface(new Bridge(), "DandabNative");

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                // 단답카드 안의 페이지(필기 기출 등)는 앱 안에서, 다른 사이트(구글 AI 검색 등)는 브라우저로
                if (HOST.equals(u.getHost())) return false;
                // 구글 AI 검색은 앱 안에서 바로 열어요 (검색어가 들어간 채로 바로 검색, 따로 누를 필요 없음)
                // 구글 AI 검색은 문제 화면 위에 따로 띄워요. 문제 화면은 그대로라 뒤로 가면 풀던 문제로 돌아와요
                if (isGoogleSearch(u)) { showAi(u.toString()); return true; }
                openOutside(u);
                return true;
            }

            @Override
            public void onPageStarted(WebView v, String url, android.graphics.Bitmap fav) {
                Uri u = Uri.parse(url);
                curHost = u.getHost() == null ? "" : u.getHost();
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                firstRunAsk();
                // 새로 받기가 끝나면 '받는 중' 표시를 지워요
                if (refreshing) { refreshing = false; say("최신 화면이에요 ✓", 4000); }
            }
        });
        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pickCb != null) pickCb.onReceiveValue(null);
                pickCb = cb;
                try {
                    startActivityForResult(p.createIntent(), PICK);
                } catch (Exception e) {
                    pickCb = null;
                    return false;
                }
                return true;
            }
        });
        wv.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) openOutside(Uri.parse(url));
        });

        if (saved != null) wv.restoreState(saved);
        else wv.loadUrl(HOME);
    }

    private View topBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(BAR);
        int p = dp(8);
        bar.setPadding(dp(14), p, p, p);

        TextView t = new TextView(this);
        title = t;
        try {
            android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            ver = pi.versionName; code = pi.versionCode;
        } catch (Exception ignored) { }
        t.setText("단답카드 " + ver);
        t.setTextColor(Color.WHITE);
        t.setTextSize(14);
        bar.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        bar.addView(btn("💾 기록", v -> recordMenu()));
        View gap0 = new View(this);
        bar.addView(gap0, new LinearLayout.LayoutParams(dp(6), 1));
        bar.addView(btn("홈", v -> { hideAi(); wv.loadUrl(HOME); }));
        View gap = new View(this);
        bar.addView(gap, new LinearLayout.LayoutParams(dp(8), 1));
        bar.addView(btn("🔄 업데이트", v -> refresh()));
        return bar;
    }

    private Button btn(String label, View.OnClickListener on) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setMinHeight(dp(44));
        b.setMinimumHeight(dp(44));
        b.setOnClickListener(on);
        return b;
    }

    /** 바 글자를 잠깐 바꿨다가 원래대로 */
    private void say(String msg, int ms) {
        title.setText("단답카드 " + ver + " · " + msg);
        if (ms > 0) title.postDelayed(() -> { if (!refreshing && dlId < 0) title.setText("단답카드 " + ver); }, ms);
    }

    /**
     * 🔄 업데이트: ① 새 앱(APK)이 나왔는지 먼저 보고, 있으면 받아서 설치 화면을 열어요.
     * ② 앱이 최신이면 화면(웹)만 새로 받아요. 끝나면 '최신 화면이에요 ✓'로 끝을 알려요.
     */
    private void refresh() {
        if (refreshing || dlId >= 0) return;
        refreshing = true;
        say("새 판 확인 중", 0);
        new Thread(() -> {
            int latest = latestCode();
            runOnUiThread(() -> {
                if (latest > code) { refreshing = false; downloadApp(latest); }
                else refreshWeb();
            });
        }).start();
    }

    /** 릴리스 제목 '(1.0.N)'에서 N(= versionCode)을 읽어요. 못 읽으면 -1 */
    private int latestCode() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(RELEASE_API).openConnection();
            c.setConnectTimeout(6000); c.setReadTimeout(6000);
            c.setRequestProperty("Accept", "application/vnd.github+json");
            StringBuilder b = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                String line; while ((line = r.readLine()) != null) b.append(line);
            }
            Matcher m = Pattern.compile("\\(1\\.0\\.(\\d+)\\)").matcher(b.toString());
            return m.find() ? Integer.parseInt(m.group(1)) : -1;
        } catch (Exception e) {
            return -1;
        } finally { if (c != null) c.disconnect(); }
    }

    /** 화면(웹)만 새로: 캐시·오프라인 저장본을 비우고 다시 불러와요 (공부 기록은 그대로) */
    private void refreshWeb() {
        say("새로 받는 중", 0);
        wv.clearCache(true);
        wv.evaluateJavascript(
            "(function(){try{if(window.caches)caches.keys().then(function(k){k.forEach(function(n){caches.delete(n)})})}catch(e){}" +
            "try{if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister()})})}catch(e){}return 1})()", null);
        wv.postDelayed(() -> {
            String u = wv.getUrl();
            if (u == null || !u.startsWith("http")) u = HOME;
            wv.loadUrl(u);
        }, 1200);
        // 페이지가 끝까지 안 떠도 12초 뒤엔 표시를 정리해요
        wv.postDelayed(() -> { if (refreshing) { refreshing = false; say("인터넷이 느려요 · 다시 눌러 주세요", 5000); } }, 12000);
    }

    /** 새 앱을 받아 설치 화면을 열어요. 안 되면 브라우저로 받게 해요. */
    private void downloadApp(int latest) {
        try {
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request rq = new DownloadManager.Request(Uri.parse(APK_URL));
            rq.setTitle("단답카드 1.0." + latest);
            rq.setMimeType("application/vnd.android.package-archive");
            rq.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            rq.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "dandab-card-1.0." + latest + ".apk");
            dlId = dm.enqueue(rq);
            say("새 앱 1.0." + latest + " 받는 중", 0);
        } catch (Exception e) {
            dlId = -1;
            say("브라우저에서 새 앱을 받아요", 5000);
            openOutside(Uri.parse(APK_URL));
        }
    }

    private final BroadcastReceiver dlDone = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent it) {
            long id = it.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
            if (id != dlId || id < 0) return;
            dlId = -1;
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            Uri apk = null;
            try { apk = dm.getUriForDownloadedFile(id); } catch (Exception ignored) { }
            if (apk == null) { say("받기에 실패했어요 · 브라우저로 받아요", 5000); openOutside(Uri.parse(APK_URL)); return; }
            try {
                Intent in = new Intent(Intent.ACTION_VIEW);
                in.setDataAndType(apk, "application/vnd.android.package-archive");
                in.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(in);
                say("설치 화면에서 '업데이트'를 눌러 주세요", 8000);
            } catch (Exception e) {
                say("설치 화면을 못 열었어요 · 브라우저로 받아요", 5000);
                openOutside(Uri.parse(APK_URL));
            }
        }
    };

    @Override
    protected void onStart() {
        super.onStart();
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(dlDone, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(dlDone, f);
    }

    @Override
    protected void onStop() {
        try { unregisterReceiver(dlDone); } catch (Exception ignored) { }
        super.onStop();
    }

    static boolean isGoogleSearch(Uri u) {
        String h = u.getHost();
        return h != null && (h.equals("www.google.com") || h.equals("google.com") || h.equals("www.google.co.kr"))
                && u.getPath() != null && u.getPath().startsWith("/search");
    }

    private void openOutside(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /* ---------- 💾 공부 기록 백업·복원 ----------
     * 공부 기록은 앱 안(이 기기 웹 저장소)에 있어서, 앱을 지우면 함께 지워져요.
     * 그래서 앱을 닫을 때마다 '다운로드/단답카드/dandab-backup.json'에 자동으로 백업해 두고,
     * 새로 깐 뒤에는 그 파일을 골라 불러올 수 있게 해요. 서버 주소·열쇠 같은 연결 설정은 백업하지 않아요.
     */
    class Bridge {
        @JavascriptInterface
        public void saveBackup(String json) {
            if (!HOST.equals(curHost) || json == null || json.length() < 3) return;   // 단답카드 페이지만
            writeBackup(json);
        }
    }

    private static final String DUMP_JS =
        "(function(){try{var o={},re=new RegExp('" + SKIP_RE + "','i');for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!re.test(k))o[k]=localStorage.getItem(k)}" +
        "if(Object.keys(o).length)DandabNative.saveBackup(JSON.stringify({app:'dandab',at:new Date().toISOString(),data:o}))}catch(e){}})()";

    private void backupNow() { if (wv != null && HOST.equals(curHost)) wv.evaluateJavascript(DUMP_JS, null); }

    private void writeBackup(String json) {
        try {
            byte[] bytes = json.getBytes("UTF-8");
            if (Build.VERSION.SDK_INT >= 29) {
                Uri u = null;
                String saved = prefs.getString("backupUri", null);
                if (saved != null) u = Uri.parse(saved);
                OutputStream os = null;
                if (u != null) { try { os = getContentResolver().openOutputStream(u, "wt"); } catch (Exception e) { os = null; } }
                if (os == null) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, BACKUP_NAME);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/단답카드");
                    u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (u == null) return;
                    prefs.edit().putString("backupUri", u.toString()).apply();
                    os = getContentResolver().openOutputStream(u, "wt");
                }
                try { os.write(bytes); } finally { os.close(); }
            } else {
                java.io.File d = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (d == null) return;
                try (java.io.FileOutputStream f = new java.io.FileOutputStream(new java.io.File(d, BACKUP_NAME))) { f.write(bytes); }
            }
            prefs.edit().putLong("backupAt", System.currentTimeMillis()).apply();
        } catch (Exception ignored) { }
    }

    private void recordMenu() {
        long at = prefs.getLong("backupAt", 0);
        String when = at == 0 ? "아직 백업이 없어요" : "마지막 자동 백업: " + new java.text.SimpleDateFormat("M월 d일 HH:mm", java.util.Locale.KOREA).format(new java.util.Date(at));
        new AlertDialog.Builder(this)
            .setTitle("공부 기록")
            .setMessage("앱을 닫을 때마다 '다운로드/단답카드/" + BACKUP_NAME + "'에 기록을 자동 백업해요.\n" + when +
                "\n\n앱을 새로 깔았다면 '불러오기'로 그 파일을 골라 주세요. 앱 업데이트는 지우지 말고 덮어써 깔면 기록이 그대로 남아요.")
            .setPositiveButton("지금 백업", (d, w) -> { backupNow(); say("백업했어요 ✓", 3000); })
            .setNeutralButton("불러오기", (d, w) -> pickBackup())
            .setNegativeButton("닫기", null)
            .show();
    }

    private void pickBackup() {
        Intent it = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        it.addCategory(Intent.CATEGORY_OPENABLE);
        it.setType("*/*");
        try { startActivityForResult(it, RESTORE); } catch (Exception e) { say("파일을 고를 수 없어요", 4000); }
    }

    private void restoreFrom(Uri u) {
        try (InputStream in = getContentResolver().openInputStream(u)) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            JSONObject root = new JSONObject(bo.toString("UTF-8"));
            JSONObject data = root.optJSONObject("data");
            if (data == null || !"dandab".equals(root.optString("app"))) { say("단답카드 백업 파일이 아니에요", 5000); return; }
            String js = "(function(d){var re=new RegExp('" + SKIP_RE + "','i');for(var k in d){if(!re.test(k)&&typeof d[k]==='string')localStorage.setItem(k,d[k])}location.reload()})(" + data.toString() + ")";
            if (!HOST.equals(curHost)) { wv.loadUrl(HOME); wv.postDelayed(() -> wv.evaluateJavascript(js, null), 2500); }
            else wv.evaluateJavascript(js, null);
            prefs.edit().putBoolean("asked", true).apply();
            say("기록을 불러왔어요 ✓", 5000);
        } catch (Exception e) {
            say("불러오지 못했어요 · 파일을 확인해 주세요", 5000);
        }
    }

    /** 처음 깐 뒤 한 번만: 예전 백업이 있으면 불러올지 물어요 */
    private void firstRunAsk() {
        if (prefs.getBoolean("asked", false) || !HOST.equals(curHost)) return;
        prefs.edit().putBoolean("asked", true).apply();
        new AlertDialog.Builder(this)
            .setTitle("예전 공부 기록이 있나요?")
            .setMessage("예전에 백업해 둔 'dandab-backup.json'이 있으면 골라서 불러올 수 있어요. 나중에 맨 위 💾 기록에서도 할 수 있어요.")
            .setPositiveButton("불러오기", (d, w) -> pickBackup())
            .setNegativeButton("나중에", null)
            .show();
    }

    @Override
    protected void onPause() {
        backupNow();
        super.onPause();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == RESTORE) {
            if (res == RESULT_OK && data != null && data.getData() != null) restoreFrom(data.getData());
            return;
        }
        if (req == PICK && pickCb != null) {
            pickCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            pickCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        wv.saveState(out);
    }

    /** 구글 AI 검색 창: 문제 화면 위에 겹쳐 띄우고, 닫으면 풀던 문제가 그대로 보여요 */
    private void showAi(String url) {
        if (aiLayer == null) {
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setBackgroundColor(Color.WHITE);
            LinearLayout top = new LinearLayout(this);
            top.setGravity(Gravity.CENTER_VERTICAL);
            top.setBackgroundColor(0xFFEEF2F8);
            top.setPadding(dp(6), dp(4), dp(10), dp(4));
            top.addView(btn("← 문제로 돌아가기", v -> hideAi()));
            TextView t = new TextView(this);
            t.setText("  구글 AI 검색");
            t.setTextColor(0xFF555B66);
            top.addView(t);
            box.addView(top, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            aiView = new WebView(this);
            WebSettings a = aiView.getSettings();
            a.setJavaScriptEnabled(true);
            a.setDomStorageEnabled(true);
            aiView.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                    String sc = r.getUrl().getScheme();
                    if ("http".equals(sc) || "https".equals(sc)) return false;
                    openOutside(r.getUrl());
                    return true;
                }
            });
            box.addView(aiView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
            aiLayer = box;
            holder.addView(box, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }
        aiView.loadUrl(url);
        aiLayer.setVisibility(View.VISIBLE);
    }

    private void hideAi() {
        if (aiLayer == null) return;
        aiLayer.setVisibility(View.GONE);
        aiView.loadUrl("about:blank");
        aiView.clearHistory();
    }

    @Override
    public void onBackPressed() {
        if (aiLayer != null && aiLayer.getVisibility() == View.VISIBLE) { hideAi(); return; }
        if (wv.canGoBack()) wv.goBack();
        else super.onBackPressed();
    }
}
