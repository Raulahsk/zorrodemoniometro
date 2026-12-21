package es.zorro.demoniometro;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.pm.PackageManager;
import android.os.ParcelUuid;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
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
 *
 * Para el juego de caza además: da permiso de GPS, cámara y micrófono a la página (pidiéndolos
 * al sistema la primera vez) y hace de detector de azufre por Bluetooth: cada móvil anuncia los
 * 8 primeros caracteres de su id y escucha los de los demás (window.zdmBle(id, rssi)).
 * A menos de ~3 m la señal canta más que una zorra en un karaoke.
 */
public class MainActivity extends Activity {
    static final String WEB = "https://raulahsk.github.io/zorrodemoniometro/";
    static final long LARGO_MS = 700;

    static final ParcelUuid UUID_ZDM = ParcelUuid.fromString("5a6f7272-612d-4465-6d6f-6e696f210001");
    static final int PET_WEB = 1, PET_GEO = 2, PET_BLE = 3;

    WebView web;
    PermissionRequest webPendiente;
    String geoOrigen; GeolocationPermissions.Callback geoPendiente;
    String bleId = "";
    BluetoothLeAdvertiser anunciante; BluetoothLeScanner escaner;
    AdvertiseCallback alAnunciar; ScanCallback alEscanear;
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
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origen, GeolocationPermissions.Callback cb) {
                if (tengo(Manifest.permission.ACCESS_FINE_LOCATION)) { cb.invoke(origen, true, false); return; }
                geoOrigen = origen; geoPendiente = cb;
                pedir(PET_GEO, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION);
            }
            @Override
            public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { public void run() {
                    List<String> falta = new ArrayList<>();
                    for (String q : r.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(q) && !tengo(Manifest.permission.CAMERA)) falta.add(Manifest.permission.CAMERA);
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(q) && !tengo(Manifest.permission.RECORD_AUDIO)) falta.add(Manifest.permission.RECORD_AUDIO);
                    }
                    if (falta.isEmpty()) { r.grant(r.getResources()); return; }
                    if (webPendiente != null) webPendiente.deny();
                    webPendiente = r;
                    pedir(PET_WEB, falta.toArray(new String[0]));
                }});
            }
        });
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

    boolean tengo(String p) {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED;
    }

    void pedir(int codigo, String... permisos) {
        if (Build.VERSION.SDK_INT >= 23) requestPermissions(permisos, codigo);
    }

    @Override
    public void onRequestPermissionsResult(int codigo, String[] permisos, int[] res) {
        boolean todos = res.length > 0;
        for (int r : res) if (r != PackageManager.PERMISSION_GRANTED) todos = false;
        if (codigo == PET_GEO && geoPendiente != null) {
            geoPendiente.invoke(geoOrigen, tengo(Manifest.permission.ACCESS_FINE_LOCATION) || tengo(Manifest.permission.ACCESS_COARSE_LOCATION), false);
            geoPendiente = null;
        } else if (codigo == PET_WEB && webPendiente != null) {
            List<String> ok = new ArrayList<>();
            for (String q : webPendiente.getResources()) {
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(q) && tengo(Manifest.permission.CAMERA)) ok.add(q);
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(q) && tengo(Manifest.permission.RECORD_AUDIO)) ok.add(q);
            }
            if (ok.isEmpty()) webPendiente.deny(); else webPendiente.grant(ok.toArray(new String[0]));
            webPendiente = null;
        } else if (codigo == PET_BLE && todos) {
            bleArrancar();
        }
        inmersivo();
    }

    /* ---------- Bluetooth: detector de azufre de corto alcance ---------- */
    String[] permisosBle() {
        if (Build.VERSION.SDK_INT >= 31) return new String[] { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT };
        return new String[] { Manifest.permission.ACCESS_FINE_LOCATION };
    }

    void ble(String id) {
        bleParar();
        bleId = id == null ? "" : id.replaceAll("[^0-9a-fA-F]", "").toLowerCase();
        if (bleId.length() != 8) return;
        for (String p : permisosBle()) if (!tengo(p)) { pedir(PET_BLE, permisosBle()); return; }
        bleArrancar();
    }

    void bleArrancar() {
        if (bleId.length() != 8) return;
        try {
            BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
            if (ad == null || !ad.isEnabled()) return;
            byte[] datos = new byte[4];
            for (int i = 0; i < 4; i++) datos[i] = (byte) Integer.parseInt(bleId.substring(i * 2, i * 2 + 2), 16);
            anunciante = ad.getBluetoothLeAdvertiser();
            if (anunciante != null) {
                alAnunciar = new AdvertiseCallback() { };
                anunciante.startAdvertising(
                    new AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                        .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM).setConnectable(false).build(),
                    new AdvertiseData.Builder().setIncludeDeviceName(false).addServiceData(UUID_ZDM, datos).build(),
                    alAnunciar);
            }
            escaner = ad.getBluetoothLeScanner();
            if (escaner != null) {
                alEscanear = new ScanCallback() {
                    @Override public void onScanResult(int tipo, ScanResult r) { avisarBle(r); }
                    @Override public void onBatchScanResults(List<ScanResult> rs) { for (ScanResult r : rs) avisarBle(r); }
                };
                escaner.startScan(
                    Collections.singletonList(new ScanFilter.Builder().setServiceData(UUID_ZDM, new byte[0], new byte[0]).build()),
                    new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
                    alEscanear);
            }
        } catch (SecurityException e) { } catch (Exception e) { }
    }

    void avisarBle(ScanResult r) {
        if (r.getScanRecord() == null) return;
        byte[] d = r.getScanRecord().getServiceData(UUID_ZDM);
        if (d == null || d.length < 4) return;
        StringBuilder h = new StringBuilder();
        for (int i = 0; i < 4; i++) h.append(String.format("%02x", d[i] & 0xff));
        final String js = "window.zdmBle && window.zdmBle('" + h + "'," + r.getRssi() + ")";
        runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(js, null); } });
    }

    void bleParar() {
        try { if (anunciante != null && alAnunciar != null) anunciante.stopAdvertising(alAnunciar); } catch (Exception e) { }
        try { if (escaner != null && alEscanear != null) escaner.stopScan(alEscanear); } catch (Exception e) { }
        anunciante = null; escaner = null; alAnunciar = null; alEscanear = null;
    }

    @Override
    protected void onDestroy() {
        bleParar();
        super.onDestroy();
    }

    @Override
    protected void onResume() {
        super.onResume();
        inmersivo();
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
        public void ble(final String id) {
            runOnUiThread(new Runnable() { public void run() { MainActivity.this.ble(id); } });
        }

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
