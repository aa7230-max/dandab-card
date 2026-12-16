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
import android.widget.Toast;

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
                openOutside(u);
                return true;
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
        String ver = "";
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

    /** 새 화면 받기: 웹 캐시와 오프라인 저장본만 비우고 다시 불러와요 (공부 기록은 그대로) */
    private void refresh() {
        wv.clearCache(true);
        wv.evaluateJavascript(
            "(function(){var p=[];try{if(window.caches)p.push(caches.keys().then(function(k){return Promise.all(k.map(function(n){return caches.delete(n)}))}))}catch(e){}" +
            "try{if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}))}catch(e){}" +
            "Promise.all(p).then(function(){location.reload()},function(){location.reload()})})()", null);
        Toast.makeText(this, "최신 화면을 새로 받는 중이에요", Toast.LENGTH_SHORT).show();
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
