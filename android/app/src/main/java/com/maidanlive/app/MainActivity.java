package com.maidanlive.app;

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

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MaidanNativePlugin.class);
        super.onCreate(savedInstanceState);

        Bridge activeBridge = getBridge();
        if (activeBridge != null) {
            activeBridge.addWebViewListener(new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    Logger.error("MaidanLive", "WebView render process gone; attempting safe recovery.", null);
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastRendererRecoveryElapsedMs > 5000L) {
                        lastRendererRecoveryElapsedMs = now;
                        runOnUiThread(() -> {
                            if (!isFinishing() && !isDestroyed()) {
                                recreate();
                            }
                        });
                    }
                    return true;
                }
            });
        }
    }
}
