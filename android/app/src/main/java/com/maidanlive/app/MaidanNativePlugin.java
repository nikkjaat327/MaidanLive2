package com.maidanlive.app;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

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
}
