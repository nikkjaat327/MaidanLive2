package com.maidanlive.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Logger;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static long lastRendererRecoveryElapsedMs = 0L;
    private boolean isActivityForeground = false;
    private boolean pendingRendererRecovery = false;

    private void triggerDeferredRendererRecovery() {
        long now = SystemClock.elapsedRealtime();
        if (now - lastRendererRecoveryElapsedMs < 5000L) {
            return;
        }
        lastRendererRecoveryElapsedMs = now;
        pendingRendererRecovery = false;
        runOnUiThread(() -> {
            if (!isFinishing() && !isDestroyed()) {
                recreate();
            }
        });
    }

    private void handleNotificationIntent(Intent intent) {
        if (intent == null) return;
        String url = intent.getStringExtra(MaidanPushJobService.EXTRA_NOTIFICATION_URL);
        if (url != null && !url.trim().isEmpty()) {
            intent.removeExtra(MaidanPushJobService.EXTRA_NOTIFICATION_URL);
            MaidanNativePlugin.dispatchNavigationToBridge(this, url);
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MaidanNativePlugin.class);
        registerPlugin(MaidanMediaLibraryPlugin.class);
        super.onCreate(savedInstanceState);
        handleNotificationIntent(getIntent());

        Bridge activeBridge = getBridge();
        if (activeBridge != null) {
            activeBridge.addWebViewListener(new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    boolean didCrash = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && detail != null && detail.didCrash();
                    Logger.error(
                        "MaidanLive",
                        "WebView render process gone (didCrash=" + didCrash + ", foreground=" + isActivityForeground + ")",
                        null
                    );
                    if (!isActivityForeground) {
                        // Android OS reclaimed the idle background WebView renderer; defer recovery until user returns.
                        pendingRendererRecovery = true;
                        return true;
                    }
                    triggerDeferredRendererRecovery();
                    return true;
                }
            });
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        isActivityForeground = true;
        if (pendingRendererRecovery) {
            triggerDeferredRendererRecovery();
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    @Override
    public void onPause() {
        isActivityForeground = false;
        super.onPause();
    }
}
