package com.maidanlive.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;

import org.json.JSONObject;

@CapacitorPlugin(
    name = "MaidanNative",
    permissions = {
        @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera"),
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone"),
        @Permission(
            strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION },
            alias = "location"
        ),
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications"),
        @Permission(strings = { Manifest.permission.READ_MEDIA_IMAGES }, alias = "photos33"),
        @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "photosLegacy")
    }
)
public class MaidanNativePlugin extends Plugin {
    private static WeakReference<Bridge> activeBridgeRef = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activeBridgeRef = new WeakReference<>(getBridge());
        MaidanPushJobService.ensureNotificationChannels(getContext());
    }

    public static void dispatchNavigationToBridge(Context ctx, String rawUrl) {
        if (ctx == null || rawUrl == null || rawUrl.trim().isEmpty()) return;
        String safeUrl = MaidanPushJobService.sanitizeInternalUrl(rawUrl);
        SharedPreferences prefs = ctx.getSharedPreferences(MaidanPushJobService.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(MaidanPushJobService.KEY_PENDING_URL, safeUrl).apply();
        Bridge bridge = activeBridgeRef.get();
        if (bridge != null) {
            try {
                String payload = new JSONObject().put("url", safeUrl).toString();
                bridge.triggerWindowJSEvent("maidanlive:push-navigate", payload);
            } catch (Exception ignored) {
                // Pending URL remains persisted for polling on resume
            }
        }
    }

    private boolean isPushConfiguredInternal() {
        try {
            Context ctx = getContext();
            if (ctx == null) return false;
            int resId = ctx.getResources().getIdentifier("google_app_id", "string", ctx.getPackageName());
            if (resId == 0) return false;
            String appId = ctx.getString(resId);
            return appId != null && !appId.trim().isEmpty();
        } catch (Exception e) {
            return false;
        }
    }

    private String resolveSinglePermissionState(String permissionName) {
        try {
            Context ctx = getContext();
            if (ctx == null) return "prompt";
            if (ContextCompat.checkSelfPermission(ctx, permissionName) == PackageManager.PERMISSION_GRANTED) {
                return "granted";
            }
            if (getActivity() != null && ActivityCompat.shouldShowRequestPermissionRationale(getActivity(), permissionName)) {
                return "prompt-with-rationale";
            }
        } catch (Exception ignored) {
            // Fall back safely to prompt
        }
        return "prompt";
    }

    private String resolveNotificationsState() {
        try {
            Context ctx = getContext();
            if (ctx == null) return "prompt";
            boolean systemEnabled = true;
            try {
                systemEnabled = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
            } catch (Exception ignored) {
                systemEnabled = true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                int perm = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS);
                if (perm == PackageManager.PERMISSION_GRANTED) {
                    return systemEnabled ? "granted" : "denied";
                }
                if (getActivity() != null && ActivityCompat.shouldShowRequestPermissionRationale(getActivity(), Manifest.permission.POST_NOTIFICATIONS)) {
                    return "prompt-with-rationale";
                }
                return "prompt";
            }
            return systemEnabled ? "granted" : "denied";
        } catch (Exception ignored) {
            return "prompt";
        }
    }

    private String resolvePhotosState() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return resolveSinglePermissionState(Manifest.permission.READ_MEDIA_IMAGES);
        }
        return resolveSinglePermissionState(Manifest.permission.READ_EXTERNAL_STORAGE);
    }

    private String resolveLocationState() {
        try {
            Context ctx = getContext();
            if (ctx == null) return "prompt";
            boolean fine = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            boolean coarse = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (fine || coarse) {
                return "granted";
            }
            if (getActivity() != null && ActivityCompat.shouldShowRequestPermissionRationale(getActivity(), Manifest.permission.ACCESS_FINE_LOCATION)) {
                return "prompt-with-rationale";
            }
        } catch (Exception ignored) {
            // Fall back safely to prompt
        }
        return "prompt";
    }

    private boolean isLocationServicesEnabled() {
        try {
            Context ctx = getContext();
            if (ctx == null) return false;
            LocationManager lm = (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return false;
            boolean gps = lm.isProviderEnabled(LocationManager.GPS_PROVIDER);
            boolean net = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
            return gps || net;
        } catch (Exception e) {
            return false;
        }
    }

    private JSObject buildStatusSnapshot() {
        JSObject result = new JSObject();
        result.put("notifications", resolveNotificationsState());
        result.put("camera", resolveSinglePermissionState(Manifest.permission.CAMERA));
        result.put("microphone", resolveSinglePermissionState(Manifest.permission.RECORD_AUDIO));
        result.put("photos", resolvePhotosState());
        result.put("location", resolveLocationState());
        result.put("locationServicesEnabled", isLocationServicesEnabled());
        result.put("pushConfigured", isPushConfiguredInternal());
        result.put("sdkInt", Build.VERSION.SDK_INT);
        return result;
    }

    @PluginMethod
    public void isPushConfigured(PluginCall call) {
        JSObject out = new JSObject();
        out.put("configured", isPushConfiguredInternal());
        call.resolve(out);
    }

    @PluginMethod
    public void getAllPermissionStatuses(PluginCall call) {
        try {
            call.resolve(buildStatusSnapshot());
        } catch (Exception e) {
            call.reject("Unable to read permission statuses", e);
        }
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        try {
            String key = call.getString("permission", "");
            if ("camera".equals(key)) {
                requestPermissionForAlias("camera", call, "onPermissionResult");
                return;
            }
            if ("microphone".equals(key)) {
                requestPermissionForAlias("microphone", call, "onPermissionResult");
                return;
            }
            if ("location".equals(key)) {
                requestPermissionForAlias("location", call, "onPermissionResult");
                return;
            }
            if ("notifications".equals(key)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    requestPermissionForAlias("notifications", call, "onPermissionResult");
                } else {
                    JSObject res = buildStatusSnapshot();
                    res.put("requested", key);
                    res.put("status", resolveNotificationsState());
                    call.resolve(res);
                }
                return;
            }
            if ("photos".equals(key)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    requestPermissionForAlias("photos33", call, "onPermissionResult");
                } else {
                    requestPermissionForAlias("photosLegacy", call, "onPermissionResult");
                }
                return;
            }
            call.reject("Unsupported permission key: " + key);
        } catch (Exception e) {
            call.reject("Permission request failed", e);
        }
    }

    @PermissionCallback
    private void onPermissionResult(PluginCall call) {
        try {
            String key = call.getString("permission", "");
            JSObject snapshot = buildStatusSnapshot();
            String status = snapshot.getString(key, "prompt");

            if ("camera".equals(key) && getPermissionState("camera") == PermissionState.DENIED) {
                status = "denied";
            } else if ("microphone".equals(key) && getPermissionState("microphone") == PermissionState.DENIED) {
                status = "denied";
            } else if ("location".equals(key) && getPermissionState("location") == PermissionState.DENIED) {
                status = "denied";
            } else if ("notifications".equals(key) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState("notifications") == PermissionState.DENIED) {
                status = "denied";
            } else if ("photos".equals(key)) {
                String alias = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ? "photos33" : "photosLegacy";
                if (getPermissionState(alias) == PermissionState.DENIED) {
                    status = "denied";
                }
            }

            snapshot.put(key, status);
            snapshot.put("requested", key);
            snapshot.put("status", status);
            call.resolve(snapshot);
        } catch (Exception e) {
            call.reject("Failed to process permission callback", e);
        }
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx == null) {
                call.reject("Context unavailable");
                return;
            }
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            Uri uri = Uri.fromParts("package", ctx.getPackageName(), null);
            intent.setData(uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            JSObject out = new JSObject();
            out.put("opened", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Unable to open app settings", e);
        }
    }

    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx == null) {
                call.reject("Context unavailable");
                return;
            }
            Intent intent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            JSObject out = new JSObject();
            out.put("opened", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Unable to open location settings", e);
        }
    }

    @PluginMethod
    public void saveFileToDownloads(PluginCall call) {
        String rawBase64 = call.getString("base64Data", "");
        String rawName = call.getString("fileName", "maidanlive-download");
        String mimeType = call.getString("mimeType", "application/octet-stream");

        if (rawBase64 == null || rawBase64.trim().isEmpty()) {
            call.reject("base64Data is required");
            return;
        }

        String cleanedBase64 = rawBase64;
        int commaIdx = cleanedBase64.indexOf(',');
        if (cleanedBase64.startsWith("data:") && commaIdx > 0) {
            cleanedBase64 = cleanedBase64.substring(commaIdx + 1);
        }

        String safeName = rawName.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (safeName.isEmpty()) {
            safeName = "maidanlive-download";
        }

        try {
            byte[] bytes = Base64.decode(cleanedBase64, Base64.DEFAULT);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MaidanLive");
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                Uri itemUri = resolver.insert(collection, values);
                if (itemUri == null) {
                    call.reject("Failed to create MediaStore download entry");
                    return;
                }

                try (OutputStream out = resolver.openOutputStream(itemUri)) {
                    if (out == null) {
                        call.reject("Failed to open output stream for download");
                        return;
                    }
                    out.write(bytes);
                    out.flush();
                }

                values.clear();
                values.put(MediaStore.Downloads.IS_PENDING, 0);
                resolver.update(itemUri, values, null, null);

                JSObject res = new JSObject();
                res.put("saved", true);
                res.put("uri", itemUri.toString());
                res.put("fileName", safeName);
                call.resolve(res);
                return;
            }

            File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            File appDir = new File(downloadsDir, "MaidanLive");
            if (!appDir.exists()) {
                //noinspection ResultOfMethodCallIgnored
                appDir.mkdirs();
            }
            File outFile = new File(appDir, safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            MediaScannerConnection.scanFile(
                getContext(),
                new String[]{ outFile.getAbsolutePath() },
                new String[]{ mimeType },
                null
            );

            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("uri", Uri.fromFile(outFile).toString());
            res.put("fileName", safeName);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to save file to Downloads: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void configureBackgroundNotifications(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx == null) {
                call.reject("Context unavailable");
                return;
            }
            String apiOrigin = call.getString("apiOrigin", "");
            String authToken = call.getString("authToken", "");
            String userId = call.getString("userId", "");

            if (!MaidanPushJobService.isAllowedApiOrigin(apiOrigin) || authToken == null || authToken.trim().isEmpty()) {
                call.reject("Valid HTTPS apiOrigin and authToken are required");
                return;
            }

            SharedPreferences prefs = ctx.getSharedPreferences(MaidanPushJobService.PREFS_NAME, Context.MODE_PRIVATE);
            String prevUserId = prefs.getString(MaidanPushJobService.KEY_USER_ID, "");
            SharedPreferences.Editor editor = prefs.edit()
                .putString(MaidanPushJobService.KEY_API_ORIGIN, apiOrigin.trim().replaceAll("/+$", ""))
                .putString(MaidanPushJobService.KEY_AUTH_TOKEN, authToken.trim())
                .putString(MaidanPushJobService.KEY_USER_ID, userId != null ? userId.trim() : "");

            if (!prevUserId.equals(userId != null ? userId.trim() : "")
                || prefs.getString(MaidanPushJobService.KEY_LAST_CHECKED_ISO, "").isEmpty()) {
                editor.putString(MaidanPushJobService.KEY_LAST_CHECKED_ISO, MaidanPushJobService.nowIsoUtc(-2L * 60L * 1000L));
                if (!prevUserId.equals(userId != null ? userId.trim() : "")) {
                    editor.putString(MaidanPushJobService.KEY_SEEN_IDS, "[]");
                }
            }
            editor.apply();

            MaidanPushJobService.ensureNotificationChannels(ctx);
            MaidanPushJobService.scheduleJob(ctx);

            JSObject out = new JSObject();
            out.put("configured", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Failed to configure background notifications: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void clearBackgroundNotifications(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx != null) {
                MaidanPushJobService.cancelJob(ctx);
                SharedPreferences prefs = ctx.getSharedPreferences(MaidanPushJobService.PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit()
                    .remove(MaidanPushJobService.KEY_AUTH_TOKEN)
                    .remove(MaidanPushJobService.KEY_USER_ID)
                    .remove(MaidanPushJobService.KEY_LAST_CHECKED_ISO)
                    .remove(MaidanPushJobService.KEY_SEEN_IDS)
                    .remove(MaidanPushJobService.KEY_PENDING_URL)
                    .apply();
            }
            JSObject out = new JSObject();
            out.put("cleared", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Failed to clear background notifications", e);
        }
    }

    @PluginMethod
    public void showLocalNotification(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx == null) {
                call.reject("Context unavailable");
                return;
            }
            String id = call.getString("id", "local-" + System.currentTimeMillis());
            String title = call.getString("title", "MaidanLive");
            String body = call.getString("body", "");
            String url = call.getString("url", "/notifications");
            String tag = call.getString("tag", id);
            String channelId = call.getString("channelId", "general_notifications");
            String senderAvatar = call.getString("senderAvatar", "");

            new Thread(() -> MaidanPushJobService.showInstagramStyleNotification(
                ctx.getApplicationContext(),
                id,
                title,
                body,
                url,
                tag,
                channelId,
                senderAvatar,
                true
            )).start();

            JSObject out = new JSObject();
            out.put("shown", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Failed to show notification", e);
        }
    }

    @PluginMethod
    public void getPendingNotificationUrl(PluginCall call) {
        try {
            Context ctx = getContext();
            String url = "";
            if (ctx != null) {
                SharedPreferences prefs = ctx.getSharedPreferences(MaidanPushJobService.PREFS_NAME, Context.MODE_PRIVATE);
                url = prefs.getString(MaidanPushJobService.KEY_PENDING_URL, "");
                if (url != null && !url.isEmpty()) {
                    prefs.edit().remove(MaidanPushJobService.KEY_PENDING_URL).apply();
                }
            }
            JSObject out = new JSObject();
            out.put("url", url != null ? url : "");
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Failed to read pending notification url", e);
        }
    }

    @PluginMethod
    public void clearPendingNotificationUrl(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx != null) {
                SharedPreferences prefs = ctx.getSharedPreferences(MaidanPushJobService.PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit().remove(MaidanPushJobService.KEY_PENDING_URL).apply();
            }
            JSObject out = new JSObject();
            out.put("cleared", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Failed to clear pending notification url", e);
        }
    }

    @PluginMethod
    public void setScreenOrientation(PluginCall call) {
        try {
            Activity activity = getActivity();
            if (activity == null || activity.isFinishing()) {
                call.reject("Activity unavailable");
                return;
            }
            String orientation = call.getString("orientation", "unspecified");
            boolean immersive = Boolean.TRUE.equals(call.getBoolean("immersive", false));

            final int targetOrientation;
            if ("landscape".equalsIgnoreCase(orientation)) {
                targetOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
            } else if ("portrait".equalsIgnoreCase(orientation)) {
                targetOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
            } else {
                targetOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
            }

            activity.runOnUiThread(() -> {
                try {
                    activity.setRequestedOrientation(targetOrientation);
                    Window window = activity.getWindow();
                    if (window != null) {
                        WindowInsetsControllerCompat controller =
                            WindowCompat.getInsetsController(window, window.getDecorView());
                        if (immersive) {
                            WindowCompat.setDecorFitsSystemWindows(window, false);
                            if (controller != null) {
                                controller.setSystemBarsBehavior(
                                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                                );
                                controller.hide(WindowInsetsCompat.Type.systemBars());
                            }
                        } else {
                            WindowCompat.setDecorFitsSystemWindows(window, true);
                            if (controller != null) {
                                controller.show(WindowInsetsCompat.Type.systemBars());
                            }
                        }
                    }
                    JSObject out = new JSObject();
                    out.put("applied", true);
                    out.put("orientation", orientation != null ? orientation : "unspecified");
                    call.resolve(out);
                } catch (Exception inner) {
                    call.reject("Failed to update screen orientation", inner);
                }
            });
        } catch (Exception e) {
            call.reject("Failed to update screen orientation", e);
        }
    }

    @PluginMethod
    public void getScreenBrightness(PluginCall call) {
        try {
            Activity activity = getActivity();
            if (activity == null || activity.isFinishing()) {
                call.reject("Activity unavailable");
                return;
            }
            activity.runOnUiThread(() -> {
                try {
                    Window window = activity.getWindow();
                    float current = -1f;
                    if (window != null) {
                        current = window.getAttributes().screenBrightness;
                    }
                    if (current < 0f) {
                        try {
                            int sysVal = Settings.System.getInt(
                                activity.getContentResolver(),
                                Settings.System.SCREEN_BRIGHTNESS,
                                180
                            );
                            current = Math.max(0.05f, Math.min(1.0f, sysVal / 255.0f));
                        } catch (Exception ignored) {
                            current = 0.7f;
                        }
                    }
                    JSObject out = new JSObject();
                    out.put("brightness", Math.max(0.05f, Math.min(1.0f, current)));
                    out.put("isSystemDefault", window != null && window.getAttributes().screenBrightness < 0f);
                    call.resolve(out);
                } catch (Exception inner) {
                    call.reject("Failed to read screen brightness", inner);
                }
            });
        } catch (Exception e) {
            call.reject("Failed to read screen brightness", e);
        }
    }

    @PluginMethod
    public void setScreenBrightness(PluginCall call) {
        try {
            Activity activity = getActivity();
            if (activity == null || activity.isFinishing()) {
                call.reject("Activity unavailable");
                return;
            }
            Double rawValue = call.getDouble("brightness");
            if (rawValue == null) {
                call.reject("Missing brightness value");
                return;
            }
            final float clamped = rawValue.floatValue() < 0f
                ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
                : Math.max(0.05f, Math.min(1.0f, rawValue.floatValue()));

            activity.runOnUiThread(() -> {
                try {
                    Window window = activity.getWindow();
                    if (window != null) {
                        WindowManager.LayoutParams lp = window.getAttributes();
                        lp.screenBrightness = clamped;
                        window.setAttributes(lp);
                    }
                    JSObject out = new JSObject();
                    out.put("applied", true);
                    out.put("brightness", clamped);
                    call.resolve(out);
                } catch (Exception inner) {
                    call.reject("Failed to set screen brightness", inner);
                }
            });
        } catch (Exception e) {
            call.reject("Failed to set screen brightness", e);
        }
    }

    @PluginMethod
    public void resetScreenBrightness(PluginCall call) {
        try {
            Activity activity = getActivity();
            if (activity == null || activity.isFinishing()) {
                JSObject out = new JSObject();
                out.put("reset", true);
                call.resolve(out);
                return;
            }
            activity.runOnUiThread(() -> {
                try {
                    Window window = activity.getWindow();
                    if (window != null) {
                        WindowManager.LayoutParams lp = window.getAttributes();
                        lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
                        window.setAttributes(lp);
                    }
                    JSObject out = new JSObject();
                    out.put("reset", true);
                    call.resolve(out);
                } catch (Exception inner) {
                    call.reject("Failed to reset screen brightness", inner);
                }
            });
        } catch (Exception e) {
            call.reject("Failed to reset screen brightness", e);
        }
    }
}
