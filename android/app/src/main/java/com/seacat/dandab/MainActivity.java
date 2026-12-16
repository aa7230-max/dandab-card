package com.seacat.dandab;

import android.app.Activity;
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

    private WebView wv;
    private TextView title;
    private String ver = "";
    private boolean refreshing = false;
    private ValueCallback<Uri[]> pickCb;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(BAR);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(topBar(), new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        wv = new WebView(this);
        root.addView(wv, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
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

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                // 단답카드 안의 페이지(필기 기출 등)는 앱 안에서, 다른 사이트(구글 AI 검색 등)는 브라우저로
                if (HOST.equals(u.getHost())) return false;
                // 구글 AI 검색은 앱 안에서 바로 열어요 (검색어가 들어간 채로 바로 검색, 따로 누를 필요 없음)
                if (isGoogleSearch(u)) return false;
                openOutside(u);
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                // 새로 받기가 끝나면 '받는 중' 표시를 지워요
                if (refreshing) { refreshing = false; title.setText("단답카드 " + ver); }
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
        try { ver = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception ignored) { }
        t.setText("단답카드 " + ver);
        t.setTextColor(Color.WHITE);
        t.setTextSize(14);
        bar.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        bar.addView(btn("홈", v -> wv.loadUrl(HOME)));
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

    /**
     * 새 화면 받기: 웹 캐시와 오프라인 저장본만 비우고 다시 불러와요 (공부 기록은 그대로).
     * 페이지 쪽 정리가 늦거나 멈춰도 2초 뒤엔 앱이 직접 다시 불러와서, '받는 중' 표시가 남지 않아요.
     */
    private void refresh() {
        if (refreshing) return;
        refreshing = true;
        title.setText("단답카드 " + ver + " · 새로 받는 중");
        wv.clearCache(true);
        wv.evaluateJavascript(
            "(function(){var p=[];try{if(window.caches)p.push(caches.keys().then(function(k){return Promise.all(k.map(function(n){return caches.delete(n)}))}))}catch(e){}" +
            "try{if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}))}catch(e){}" +
            "return 1})()", null);
        wv.postDelayed(() -> {
            String u = wv.getUrl();
            if (u == null || !u.startsWith("http")) u = HOME;
            wv.loadUrl(u);
        }, 1200);
        // 혹시 페이지가 끝까지 안 뜨면 10초 뒤 표시만 원래대로
        wv.postDelayed(() -> { if (refreshing) { refreshing = false; title.setText("단답카드 " + ver); } }, 10000);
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

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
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

    @Override
    public void onBackPressed() {
        if (wv.canGoBack()) wv.goBack();
        else super.onBackPressed();
    }
}
