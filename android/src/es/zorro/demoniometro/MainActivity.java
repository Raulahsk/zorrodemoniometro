package es.zorro.demoniometro;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONArray;

/**
 * Carcasa mínima: abre la web del Zorradeldemoniómetro a pantalla completa y le pasa
 * las teclas de volumen (que un navegador normal nunca entrega a una página).
 *   volumen +  -> sube 10      mantener volumen + -> alerta máxima
 *   volumen -  -> baja 10      mantener volumen - -> calma total
 * Solo se capturan mientras el medidor está en marcha (la página avisa con ZorroApp.captura).
 */
public class MainActivity extends Activity {
    static final String WEB = "https://raulahsk.github.io/zorrodemoniometro/";
    static final long LARGO_MS = 700;

    WebView web;
    volatile boolean captura = false;
    boolean largoHecho = false;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xff0b0508);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " ZorroApp/1");
        web.addJavascriptInterface(new Puente(), "ZorroApp");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(WEB)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        setContentView(web);
        inmersivo();
        if (estado != null) web.restoreState(estado);
        else web.loadUrl(WEB);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) inmersivo();
    }

    @SuppressWarnings("deprecation")
    void inmersivo() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (captura && (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN)) {
            boolean sube = k == KeyEvent.KEYCODE_VOLUME_UP;
            if (e.getAction() == KeyEvent.ACTION_DOWN) {
                if (e.getRepeatCount() == 0) {
                    largoHecho = false;
                    tecla(sube ? "up" : "down");
                } else if (!largoHecho && e.getEventTime() - e.getDownTime() >= LARGO_MS) {
                    largoHecho = true;
                    tecla(sube ? "max" : "zero");
                }
            }
            return true;   // nos la comemos: el volumen del sistema no cambia
        }
        return super.dispatchKeyEvent(e);
    }

    void tecla(String t) {
        web.evaluateJavascript("window.zdmTecla && window.zdmTecla('" + t + "')", null);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    class Puente {
        @JavascriptInterface
        public void captura(boolean si) { captura = si; }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrar(String json) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null) return;
                JSONArray a = new JSONArray(json);
                long total = 0;
                long[] p = new long[a.length() + 1];
                for (int i = 0; i < a.length(); i++) { p[i + 1] = Math.max(0, a.getLong(i)); total += p[i + 1]; }
                if (total == 0) { v.cancel(); return; }
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1));
                else v.vibrate(p, -1);
            } catch (Exception e) { }
        }
    }
}
