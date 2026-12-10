package in.cibu.paattuteacher;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Main host activity for Ente Paattu Teacher (എൻ്റെ പാട്ടുടീച്ചർ).
 *
 * Serves the self-contained HTML app from assets over a virtual HTTPS origin
 * (https://paattu.local/) so Web Audio AudioWorklet, getUserMedia, and localStorage
 * run in a real secure context completely offline, while bridging Android 10+
 * AudioPlaybackCapture (App Audio), theme-synced system bars, wake lock, and JSON sharing.
 */
public class MainActivity extends Activity implements PlaybackCaptureService.Listener {
    private static final String TAG = "PaattuTeacher";
    private static final String VIRTUAL_HOST = "paattu.local";
    private static final String APP_URL = "https://" + VIRTUAL_HOST + "/";

    private static final int REQ_RECORD_AUDIO_MIC = 1001;
    private static final int REQ_RECORD_AUDIO_APP = 1002;
    private static final int REQ_MEDIA_PROJECTION = 1003;

    private static final int COLOR_LIGHT_BG = Color.parseColor("#F6F2EA");
    private static final int COLOR_DARK_BG = Color.parseColor("#130F0D");

    private FrameLayout rootContainer;
    private WebView webView;
    private PermissionRequest pendingWebAudioRequest;
    private boolean isDarkTheme = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootContainer = new FrameLayout(this);
        rootContainer.setBackgroundColor(COLOR_LIGHT_BG);
        rootContainer.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars()
                                | WindowInsets.Type.displayCutout()
                                | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                v.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom());
            }
            return insets;
        });

        webView = new WebView(this);
        webView.setBackgroundColor(COLOR_LIGHT_BG);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        rootContainer.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        setContentView(rootContainer);
        applySystemBarTheme(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                    String path = uri.getPath();
                    if ("/favicon.ico".equals(path)) {
                        return new WebResourceResponse(
                                "image/x-icon", null, 204, "No Content", null,
                                new ByteArrayInputStream(new byte[0]));
                    }
                    String rel = (path == null || path.isEmpty() || "/".equals(path))
                            ? "index.html"
                            : path.substring(1);
                    if (!rel.contains("..") && !rel.startsWith("/")) {
                        String mime = "application/octet-stream";
                        String charset = null;
                        if (rel.endsWith(".html")) { mime = "text/html"; charset = "UTF-8"; }
                        else if (rel.endsWith(".css")) { mime = "text/css"; charset = "UTF-8"; }
                        else if (rel.endsWith(".js") || rel.endsWith(".mjs")) { mime = "application/javascript"; charset = "UTF-8"; }
                        else if (rel.endsWith(".wasm")) { mime = "application/wasm"; }
                        else if (rel.endsWith(".json")) { mime = "application/json"; charset = "UTF-8"; }
                        else if (rel.endsWith(".txt")) { mime = "text/plain"; charset = "UTF-8"; }
                        try {
                            InputStream is = getAssets().open("web/" + rel);
                            Map<String, String> headers = new HashMap<>();
                            headers.put("Cache-Control", rel.endsWith(".html") ? "no-store" : "public, max-age=31536000");
                            headers.put("Access-Control-Allow-Origin", "https://" + VIRTUAL_HOST);
                            return new WebResourceResponse(mime, charset, 200, "OK", headers, is);
                        } catch (IOException e) {
                            Log.w(TAG, "Missing bundled web asset: " + rel);
                        }
                    }
                }
                // The app has no INTERNET permission, so answer external requests (the page's
                // Google Fonts links) locally instead of letting them fail. Text then uses the
                // device's own fonts.
                String scheme = uri != null ? uri.getScheme() : null;
                if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)) {
                    String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
                    if (host.contains("fonts.googleapis.com")) {
                        return new WebResourceResponse(
                                "text/css", "UTF-8", 200, "OK", null,
                                new ByteArrayInputStream("/* offline system fonts */\n".getBytes(StandardCharsets.UTF_8)));
                    }
                    return new WebResourceResponse(
                            "text/plain", "UTF-8", 204, "No Content", null,
                            new ByteArrayInputStream(new byte[0]));
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                if (uri != null && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {}
                    return true;
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                if (origin == null || !VIRTUAL_HOST.equalsIgnoreCase(origin.getHost())) {
                    request.deny();
                    return;
                }
                boolean asksAudio = false;
                for (String res : request.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                        asksAudio = true;
                        break;
                    }
                }
                if (!asksAudio) {
                    request.deny();
                    return;
                }
                runOnUiThread(() -> handleWebAudioPermissionRequest(request));
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage msg) {
                if (msg != null && msg.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Log.e(TAG, "JS Error [" + msg.lineNumber() + "]: " + msg.message());
                } else if (msg != null && msg.messageLevel() == ConsoleMessage.MessageLevel.WARNING) {
                    Log.w(TAG, "JS Warn [" + msg.lineNumber() + "]: " + msg.message());
                }
                return true;
            }
        });

        PlaybackCaptureService.setListener(this);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    this::handleBackAction);
        }
        webView.loadUrl(APP_URL);
    }

    @Override
    protected void onResume() {
        super.onResume();
        PlaybackCaptureService.setListener(this);
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        // Keep WebView JS/audio alive if App Audio capture is running in background
        if (!PlaybackCaptureService.isCapturing() && webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        PlaybackCaptureService.setListener(null);
        if (isFinishing()) {
            stopPlaybackCaptureService();
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void handleBackAction() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){ return (window.__paattuHandleBack && window.__paattuHandleBack()) ? 'true' : 'false'; })()",
                value -> {
                    if (!"\"true\"".equals(value)) {
                        runOnUiThread(this::finish);
                    }
                });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBackAction();
    }

    private void handleWebAudioPermissionRequest(PermissionRequest request) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        if (pendingWebAudioRequest != null) {
            try { pendingWebAudioRequest.deny(); } catch (Exception ignored) {}
        }
        pendingWebAudioRequest = request;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_RECORD_AUDIO_MIC);
    }

    private void launchAppAudioCaptureFlow() {
        if (Build.VERSION.SDK_INT < 29) {
            evalJs("window.__paattuAndroidCaptureStopped && window.__paattuAndroidCaptureStopped('min_sdk');");
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            String[] perms = Build.VERSION.SDK_INT >= 33
                    ? new String[]{Manifest.permission.RECORD_AUDIO, Manifest.permission.POST_NOTIFICATIONS}
                    : new String[]{Manifest.permission.RECORD_AUDIO};
            requestPermissions(perms, REQ_RECORD_AUDIO_APP);
            return;
        }
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        if (mpm == null) {
            evalJs("window.__paattuAndroidCaptureStopped && window.__paattuAndroidCaptureStopped('denied');");
            return;
        }
        Intent captureIntent;
        if (Build.VERSION.SDK_INT >= 34) {
            captureIntent = mpm.createScreenCaptureIntent(
                    android.media.projection.MediaProjectionConfig.createConfigForDefaultDisplay());
        } else {
            captureIntent = mpm.createScreenCaptureIntent();
        }
        startActivityForResult(captureIntent, REQ_MEDIA_PROJECTION);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        boolean audioGranted = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;

        if (requestCode == REQ_RECORD_AUDIO_MIC) {
            PermissionRequest req = pendingWebAudioRequest;
            pendingWebAudioRequest = null;
            if (req != null) {
                if (audioGranted) {
                    req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    req.deny();
                }
            }
        } else if (requestCode == REQ_RECORD_AUDIO_APP) {
            if (audioGranted) {
                launchAppAudioCaptureFlow();
            } else {
                evalJs("window.__paattuAndroidCaptureStopped && window.__paattuAndroidCaptureStopped('denied');");
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_MEDIA_PROJECTION) {
            if (resultCode == RESULT_OK && data != null) {
                Intent svc = new Intent(this, PlaybackCaptureService.class);
                svc.setAction(PlaybackCaptureService.ACTION_START);
                svc.putExtra(PlaybackCaptureService.EXTRA_RESULT_CODE, resultCode);
                svc.putExtra(PlaybackCaptureService.EXTRA_RESULT_DATA, data);
                if (Build.VERSION.SDK_INT >= 26) {
                    startForegroundService(svc);
                } else {
                    startService(svc);
                }
            } else {
                evalJs("window.__paattuAndroidCaptureStopped && window.__paattuAndroidCaptureStopped('denied');");
            }
        }
    }

    private void stopPlaybackCaptureService() {
        Intent svc = new Intent(this, PlaybackCaptureService.class);
        svc.setAction(PlaybackCaptureService.ACTION_STOP);
        try {
            startService(svc);
        } catch (Exception ignored) {
            stopService(new Intent(this, PlaybackCaptureService.class));
        }
    }

    private void applySystemBarTheme(boolean dark) {
        isDarkTheme = dark;
        int bg = dark ? COLOR_DARK_BG : COLOR_LIGHT_BG;
        if (rootContainer != null) rootContainer.setBackgroundColor(bg);
        if (webView != null) webView.setBackgroundColor(bg);

        Window win = getWindow();
        if (win == null) return;
        win.setStatusBarColor(bg);
        win.setNavigationBarColor(bg);

        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController ctrl = win.getInsetsController();
            if (ctrl != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                ctrl.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            View decor = win.getDecorView();
            int flags = decor.getSystemUiVisibility();
            if (dark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            decor.setSystemUiVisibility(flags);
        }
    }

    private void evalJs(String js) {
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    // ---- PlaybackCaptureService.Listener callbacks ----

    @Override
    public void onCaptureStarted(int sampleRate, boolean stereo) {
        evalJs("window.__paattuAndroidCaptureStarted && window.__paattuAndroidCaptureStarted("
                + sampleRate + "," + (stereo ? "true" : "false") + ");");
    }

    @Override
    public void onPcmBlock(String base64Pcm, long totalFrames) {
        evalJs("window.__paattuAndroidPcm && window.__paattuAndroidPcm('"
                + base64Pcm + "'," + totalFrames + ");");
    }

    @Override
    public void onCaptureStopped(String errorCode) {
        String escaped = errorCode == null ? "" : errorCode.replace("'", "");
        evalJs("window.__paattuAndroidCaptureStopped && window.__paattuAndroidCaptureStopped('"
                + escaped + "');");
    }

    // ---- JavaScript Interface exposed as window.AndroidBridge ----

    private final class AndroidBridge {
        @JavascriptInterface
        public void startAppAudioCapture() {
            runOnUiThread(() -> launchAppAudioCaptureFlow());
        }

        @JavascriptInterface
        public void stopAppAudioCapture() {
            runOnUiThread(() -> stopPlaybackCaptureService());
        }

        @JavascriptInterface
        public void onThemeChanged(String theme) {
            final boolean dark = "dark".equalsIgnoreCase(theme);
            runOnUiThread(() -> applySystemBarTheme(dark));
        }

        @JavascriptInterface
        public void setKeepScreenOn(boolean keepOn) {
            runOnUiThread(() -> {
                Window win = getWindow();
                if (win == null) return;
                if (keepOn) {
                    win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    win.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void exportJson(String filename, String jsonPayload) {
            runOnUiThread(() -> shareJsonPayload(filename, jsonPayload));
        }
    }

    private void shareJsonPayload(String rawFilename, String payload) {
        if (payload == null) return;
        String safeName = (rawFilename == null || rawFilename.isEmpty())
                ? "paattu-diagnostics.json"
                : rawFilename.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!safeName.endsWith(".json")) safeName = safeName + ".json";
        File exportDir = new File(getCacheDir(), "exports");
        if (!exportDir.exists()) exportDir.mkdirs();
        File outFile = new File(exportDir, safeName);
        try (FileOutputStream fos = new FileOutputStream(outFile)) {
            fos.write(payload.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            Log.e(TAG, "Failed to write JSON export", e);
            return;
        }
        Uri contentUri = Uri.parse("content://" + JsonExportProvider.AUTHORITY + "/" + safeName);
        Intent share = new Intent(Intent.ACTION_SEND);
        share.setType("application/json");
        share.putExtra(Intent.EXTRA_STREAM, contentUri);
        share.putExtra(Intent.EXTRA_SUBJECT, safeName);
        share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            startActivity(Intent.createChooser(share, getString(R.string.share_json_title)));
        } catch (Exception e) {
            Log.e(TAG, "Could not launch share chooser", e);
        }
    }
}
