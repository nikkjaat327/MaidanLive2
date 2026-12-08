package com.maidanlive.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.Logger;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

public class MaidanPushJobService extends JobService {
    public static final String PREFS_NAME = "MaidanNativePushPrefs";
    public static final String KEY_API_ORIGIN = "apiOrigin";
    public static final String KEY_AUTH_TOKEN = "authToken";
    public static final String KEY_USER_ID = "userId";
    public static final String KEY_LAST_CHECKED_ISO = "lastCheckedIso";
    public static final String KEY_SEEN_IDS = "seenIdsJson";
    public static final String KEY_PENDING_URL = "pendingUrl";
    public static final String EXTRA_NOTIFICATION_URL = "notificationUrl";

    private static final int JOB_ID = 41021;
    private static final long JOB_INTERVAL_MS = 15L * 60L * 1000L;
    private static final int MAX_SEEN_IDS = 120;

    private volatile boolean cancelled = false;
    private Thread workerThread = null;

    public static String sanitizeInternalUrl(String rawUrl) {
        if (rawUrl == null) return "/notifications";
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty()) return "/notifications";
        if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
            return "/notifications";
        }
        return trimmed;
    }

    public static boolean isAllowedApiOrigin(String rawOrigin) {
        if (rawOrigin == null) return false;
        String trimmed = rawOrigin.trim();
        if (trimmed.isEmpty()) return false;
        try {
            Uri uri = Uri.parse(trimmed);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null || host == null) return false;
            if ("https".equalsIgnoreCase(scheme)) {
                return true;
            }
            if ("http".equalsIgnoreCase(scheme)) {
                String lowerHost = host.toLowerCase(Locale.US);
                return "localhost".equals(lowerHost)
                    || "127.0.0.1".equals(lowerHost)
                    || "10.0.2.2".equals(lowerHost);
            }
            return false;
        } catch (Exception ignored) {
            return false;
        }
    }

    public static String nowIsoUtc(long offsetMs) {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
        return sdf.format(new Date(System.currentTimeMillis() + offsetMs));
    }

    public static void ensureNotificationChannels(Context ctx) {
        if (ctx == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        try {
            NotificationManager manager = ctx.getSystemService(NotificationManager.class);
            if (manager == null) return;

            NotificationChannel chat = new NotificationChannel(
                "chat_messages",
                "Chat & Messages",
                NotificationManager.IMPORTANCE_HIGH
            );
            chat.setDescription("Direct messages, group chats, and player enquiries");
            chat.enableVibration(true);
            chat.enableLights(true);
            manager.createNotificationChannel(chat);

            NotificationChannel live = new NotificationChannel(
                "live_match_alerts",
                "Live Match Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            live.setDescription("Live score updates, wickets, and match start alerts");
            live.enableVibration(true);
            manager.createNotificationChannel(live);

            NotificationChannel reminders = new NotificationChannel(
                "upcoming_match_reminders",
                "Upcoming Match Reminders",
                NotificationManager.IMPORTANCE_HIGH
            );
            reminders.setDescription("Reminders before scheduled matches and tournaments start");
            reminders.enableVibration(true);
            manager.createNotificationChannel(reminders);

            NotificationChannel tournament = new NotificationChannel(
                "tournament_updates",
                "Tournament & Approval Updates",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            tournament.setDescription("Fixture updates, team approvals, and verification notices");
            tournament.enableVibration(true);
            manager.createNotificationChannel(tournament);

            NotificationChannel general = new NotificationChannel(
                "general_notifications",
                "General Notifications",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            general.setDescription("Social activity, follows, and account updates");
            general.enableVibration(true);
            manager.createNotificationChannel(general);
        } catch (Exception ignored) {
            // Non-fatal on restricted OEM ROMs
        }
    }

    public static void scheduleJob(Context ctx) {
        if (ctx == null) return;
        try {
            JobScheduler scheduler = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) return;
            ComponentName component = new ComponentName(ctx, MaidanPushJobService.class);
            JobInfo.Builder builder = new JobInfo.Builder(JOB_ID, component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setPeriodic(JOB_INTERVAL_MS, 5L * 60L * 1000L);
            } else {
                builder.setPeriodic(JOB_INTERVAL_MS);
            }

            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECEIVE_BOOT_COMPLETED) == PackageManager.PERMISSION_GRANTED) {
                builder.setPersisted(true);
            }

            scheduler.schedule(builder.build());
        } catch (Exception e) {
            Logger.error("MaidanPushJob", "Unable to schedule periodic sync: " + e.getMessage(), e);
        }
    }

    public static void cancelJob(Context ctx) {
        if (ctx == null) return;
        try {
            JobScheduler scheduler = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler != null) {
                scheduler.cancel(JOB_ID);
            }
        } catch (Exception ignored) {
            // Non-fatal
        }
    }

    private static Bitmap fetchAvatarBitmap(String avatarUrl) {
        if (avatarUrl == null || avatarUrl.trim().isEmpty()) return null;
        if (!isAllowedApiOrigin(avatarUrl)) return null;
        HttpURLConnection conn = null;
        try {
            URL url = new URL(avatarUrl.trim());
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(3000);
            conn.setReadTimeout(3000);
            conn.setInstanceFollowRedirects(false);
            if (conn.getResponseCode() != HttpURLConnection.HTTP_OK) return null;
            int contentLength = conn.getContentLength();
            if (contentLength > 2 * 1024 * 1024) return null;
            try (InputStream is = conn.getInputStream()) {
                BitmapFactory.Options opts = new BitmapFactory.Options();
                opts.inSampleSize = 2;
                Bitmap decoded = BitmapFactory.decodeStream(is, null, opts);
                if (decoded == null) return null;
                return toCircularBitmap(decoded, 160);
            }
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static Bitmap toCircularBitmap(Bitmap source, int sizePx) {
        if (source == null) return null;
        int minDim = Math.min(source.getWidth(), source.getHeight());
        int xOffset = (source.getWidth() - minDim) / 2;
        int yOffset = (source.getHeight() - minDim) / 2;
        Bitmap squared = Bitmap.createBitmap(source, xOffset, yOffset, minDim, minDim);
        Bitmap scaled = Bitmap.createScaledBitmap(squared, sizePx, sizePx, true);
        if (squared != source && squared != scaled) squared.recycle();

        Bitmap output = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(output);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        Rect rect = new Rect(0, 0, sizePx, sizePx);
        canvas.drawARGB(0, 0, 0, 0);
        paint.setColor(0xFF000000);
        float radius = sizePx / 2f;
        canvas.drawCircle(radius, radius, radius, paint);
        paint.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
        canvas.drawBitmap(scaled, rect, rect, paint);
        if (scaled != source) scaled.recycle();
        return output;
    }

    public static synchronized boolean markSeenIfNew(Context ctx, String notifId) {
        if (ctx == null || notifId == null || notifId.trim().isEmpty()) return true;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SEEN_IDS, "[]");
        JSONArray arr;
        try {
            arr = new JSONArray(raw);
        } catch (Exception e) {
            arr = new JSONArray();
        }
        Set<String> set = new HashSet<>();
        for (int i = 0; i < arr.length(); i++) {
            set.add(arr.optString(i));
        }
        if (set.contains(notifId)) {
            return false;
        }
        arr.put(notifId);
        JSONArray trimmed = new JSONArray();
        int start = Math.max(0, arr.length() - MAX_SEEN_IDS);
        for (int i = start; i < arr.length(); i++) {
            trimmed.put(arr.optString(i));
        }
        prefs.edit().putString(KEY_SEEN_IDS, trimmed.toString()).apply();
        return true;
    }

    public static void showInstagramStyleNotification(
        Context ctx,
        String id,
        String title,
        String body,
        String rawUrl,
        String tag,
        String channelId,
        String senderAvatar,
        boolean dedupe
    ) {
        if (ctx == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        try {
            if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) {
                return;
            }
        } catch (Exception ignored) {
            return;
        }

        if (dedupe && id != null && !markSeenIfNew(ctx, id)) {
            return;
        }

        ensureNotificationChannels(ctx);

        String safeUrl = sanitizeInternalUrl(rawUrl);
        String safeTitle = (title != null && !title.trim().isEmpty()) ? title.trim() : "MaidanLive";
        String safeBody = (body != null && !body.trim().isEmpty()) ? body.trim() : "Tap to open MaidanLive.";
        String safeChannel = (channelId != null && !channelId.trim().isEmpty()) ? channelId.trim() : "general_notifications";
        String safeTag = (tag != null && !tag.trim().isEmpty()) ? tag.trim() : (id != null && !id.isEmpty() ? id : "maidanlive-" + System.currentTimeMillis());

        Intent tapIntent = new Intent(ctx, MainActivity.class);
        tapIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        tapIntent.putExtra(EXTRA_NOTIFICATION_URL, safeUrl);

        int reqCode = Math.abs(safeTag.hashCode());
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(ctx, reqCode, tapIntent, piFlags);

        Bitmap largeIcon = fetchAvatarBitmap(senderAvatar);
        if (largeIcon == null) {
            try {
                largeIcon = BitmapFactory.decodeResource(ctx.getResources(), R.mipmap.ic_launcher_round);
            } catch (Exception ignored) {
                largeIcon = null;
            }
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, safeChannel)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setColor(0xFFF47719)
            .setContentTitle(safeTitle)
            .setContentText(safeBody)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody).setBigContentTitle(safeTitle))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory("chat_messages".equals(safeChannel) ? NotificationCompat.CATEGORY_MESSAGE : NotificationCompat.CATEGORY_SOCIAL)
            .setAutoCancel(true)
            .setWhen(System.currentTimeMillis())
            .setShowWhen(true)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setGroup(safeTag)
            .setContentIntent(contentIntent);

        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon);
        }

        try {
            NotificationManagerCompat.from(ctx).notify(reqCode, builder.build());
        } catch (SecurityException ignored) {
            // Permission revoked mid-flight
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        cancelled = false;
        workerThread = new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                String apiOrigin = prefs.getString(KEY_API_ORIGIN, "");
                String authToken = prefs.getString(KEY_AUTH_TOKEN, "");
                String lastCheckedIso = prefs.getString(KEY_LAST_CHECKED_ISO, "");

                if (!isAllowedApiOrigin(apiOrigin) || authToken == null || authToken.trim().isEmpty()) {
                    return;
                }

                if (lastCheckedIso == null || lastCheckedIso.trim().isEmpty()) {
                    lastCheckedIso = nowIsoUtc(-10L * 60L * 1000L);
                }

                String cleanOrigin = apiOrigin.trim().replaceAll("/+$", "");
                String endpoint = cleanOrigin + "/api/v1/notifications/background-feed?since="
                    + URLEncoder.encode(lastCheckedIso, "UTF-8");

                URL url = new URL(endpoint);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setInstanceFollowRedirects(false);
                conn.setRequestProperty("Authorization", "Bearer " + authToken.trim());
                conn.setRequestProperty("Accept", "application/json");

                int status = conn.getResponseCode();
                if (status != HttpURLConnection.HTTP_OK) {
                    return;
                }

                StringBuilder sb = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8)
                )) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        if (cancelled) return;
                        sb.append(line);
                    }
                }

                JSONObject json = new JSONObject(sb.toString());
                JSONArray items = json.optJSONArray("items");
                String serverTime = json.optString("serverTime", nowIsoUtc(0L));

                if (items != null) {
                    for (int i = 0; i < items.length(); i++) {
                        if (cancelled) return;
                        JSONObject item = items.optJSONObject(i);
                        if (item == null) continue;
                        String id = item.optString("id", "");
                        String title = item.optString("title", "MaidanLive");
                        String body = item.optString("body", "");
                        String targetUrl = item.optString("url", "/notifications");
                        String tag = item.optString("tag", id);
                        String channelId = item.optString("channelId", "general_notifications");
                        String senderAvatar = item.optString("senderAvatar", "");

                        showInstagramStyleNotification(
                            getApplicationContext(),
                            id,
                            title,
                            body,
                            targetUrl,
                            tag,
                            channelId,
                            senderAvatar,
                            true
                        );
                    }
                }

                prefs.edit().putString(KEY_LAST_CHECKED_ISO, serverTime).apply();
            } catch (Exception e) {
                Logger.error("MaidanPushJob", "Background notification sync error: " + e.getMessage(), e);
            } finally {
                if (conn != null) conn.disconnect();
                jobFinished(params, false);
            }
        }, "MaidanPushSyncWorker");
        workerThread.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        cancelled = true;
        if (workerThread != null) {
            workerThread.interrupt();
        }
        return true;
    }
}
