package com.maidanlive.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.ThumbnailUtils;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.util.Size;

import androidx.activity.result.ActivityResult;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "MaidanMediaLibrary",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_MEDIA_IMAGES }, alias = "images"),
        @Permission(strings = { Manifest.permission.READ_MEDIA_VIDEO }, alias = "videos"),
        @Permission(
            strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO },
            alias = "both33"
        ),
        @Permission(
            strings = {
                Manifest.permission.READ_MEDIA_IMAGES,
                Manifest.permission.READ_MEDIA_VIDEO,
                "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"
            },
            alias = "both34"
        ),
        @Permission(
            strings = {
                Manifest.permission.READ_MEDIA_IMAGES,
                "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"
            },
            alias = "images34"
        ),
        @Permission(
            strings = {
                Manifest.permission.READ_MEDIA_VIDEO,
                "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"
            },
            alias = "videos34"
        ),
        @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "legacy")
    }
)
public class MaidanMediaLibraryPlugin extends Plugin {
    private static final String PERM_VISUAL_USER_SELECTED = "android.permission.READ_MEDIA_VISUAL_USER_SELECTED";
    private static final String CACHE_SUBDIR = "maidan_gallery_picker";

    private final ExecutorService queryExecutor = Executors.newSingleThreadExecutor();
    private final ExecutorService thumbExecutor = Executors.newFixedThreadPool(3);

    @Override
    protected void handleOnDestroy() {
        queryExecutor.shutdownNow();
        thumbExecutor.shutdownNow();
        super.handleOnDestroy();
    }

    private String resolveAccessLevel(String mediaType) {
        Context ctx = getContext();
        if (ctx == null) return "prompt";

        boolean wantsImage = !"video".equals(mediaType);
        boolean wantsVideo = !"image".equals(mediaType);

        if (Build.VERSION.SDK_INT >= 34) {
            boolean hasImg = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_IMAGES)
                == PackageManager.PERMISSION_GRANTED;
            boolean hasVid = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_VIDEO)
                == PackageManager.PERMISSION_GRANTED;
            boolean hasSelected = ContextCompat.checkSelfPermission(ctx, PERM_VISUAL_USER_SELECTED)
                == PackageManager.PERMISSION_GRANTED;

            boolean hasFull = (!wantsImage || hasImg) && (!wantsVideo || hasVid);
            if (hasFull) return "full";
            if (hasSelected || hasImg || hasVid) return "limited";

            Activity act = getActivity();
            boolean rationale = act != null && (
                (wantsImage && ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.READ_MEDIA_IMAGES))
                || (wantsVideo && ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.READ_MEDIA_VIDEO))
            );
            return rationale ? "prompt-with-rationale" : "prompt";
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            boolean hasImg = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_IMAGES)
                == PackageManager.PERMISSION_GRANTED;
            boolean hasVid = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_VIDEO)
                == PackageManager.PERMISSION_GRANTED;
            if ((!wantsImage || hasImg) && (!wantsVideo || hasVid)) return "full";
            if (hasImg || hasVid) return "limited";

            Activity act = getActivity();
            boolean rationale = act != null && (
                (wantsImage && ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.READ_MEDIA_IMAGES))
                || (wantsVideo && ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.READ_MEDIA_VIDEO))
            );
            return rationale ? "prompt-with-rationale" : "prompt";
        }

        boolean hasLegacy = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE)
            == PackageManager.PERMISSION_GRANTED;
        if (hasLegacy) return "full";
        Activity act = getActivity();
        if (act != null && ActivityCompat.shouldShowRequestPermissionRationale(act, Manifest.permission.READ_EXTERNAL_STORAGE)) {
            return "prompt-with-rationale";
        }
        return "prompt";
    }

    private String pickAliasForRequest(String mediaType) {
        if (Build.VERSION.SDK_INT >= 34) {
            if ("image".equals(mediaType)) return "images34";
            if ("video".equals(mediaType)) return "videos34";
            return "both34";
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if ("image".equals(mediaType)) return "images";
            if ("video".equals(mediaType)) return "videos";
            return "both33";
        }
        return "legacy";
    }

    private JSObject buildPermissionResult(String mediaType) {
        String level = resolveAccessLevel(mediaType);
        JSObject out = new JSObject();
        out.put("status", level);
        out.put("canBrowse", "full".equals(level) || "limited".equals(level));
        out.put("sdkInt", Build.VERSION.SDK_INT);
        return out;
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        String mediaType = call.getString("mediaType", "both");
        call.resolve(buildPermissionResult(mediaType));
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        String mediaType = call.getString("mediaType", "both");
        String alias = pickAliasForRequest(mediaType);
        requestPermissionForAlias(alias, call, "onMediaPermissionResult");
    }

    @PermissionCallback
    private void onMediaPermissionResult(PluginCall call) {
        String mediaType = call.getString("mediaType", "both");
        JSObject out = buildPermissionResult(mediaType);
        String status = out.getString("status", "prompt");
        if (!Boolean.TRUE.equals(out.getBoolean("canBrowse", false)) && !"prompt-with-rationale".equals(status)) {
            out.put("status", "denied");
        }
        call.resolve(out);
    }

    private static class AlbumAcc {
        String id;
        String name;
        int count;
        long latestDateMs;
        long coverId;
        String coverMediaType;
        String coverMimeType;
    }

    private static class RawMediaItem {
        long id;
        String uri;
        String name;
        String mimeType;
        String mediaType;
        int width;
        int height;
        long durationMs;
        long sizeBytes;
        long dateAddedMs;
        String albumId;
        String albumName;
    }

    private static int albumPriority(String name) {
        String lower = name == null ? "" : name.toLowerCase(Locale.US);
        if (lower.equals("camera")) return 1;
        if (lower.contains("whatsapp images")) return 2;
        if (lower.contains("whatsapp video")) return 3;
        if (lower.equals("screenshots") || lower.equals("screenshot")) return 4;
        if (lower.equals("downloads") || lower.equals("download")) return 5;
        if (lower.contains("screen recordings") || lower.contains("screenrecords")) return 6;
        if (lower.contains("instagram")) return 7;
        if (lower.contains("pictures")) return 8;
        return 50;
    }

    private String safeAlbumName(String bucketName, String relPath) {
        if (bucketName != null && !bucketName.trim().isEmpty()) {
            return bucketName.trim();
        }
        if (relPath != null && !relPath.trim().isEmpty()) {
            String trimmed = relPath.trim().replaceAll("/+$", "");
            int idx = trimmed.lastIndexOf('/');
            return idx >= 0 ? trimmed.substring(idx + 1) : trimmed;
        }
        return "Other";
    }

    private void scanAlbumsForCollection(
        ContentResolver resolver,
        Uri collection,
        String mediaType,
        Map<String, AlbumAcc> albums,
        AlbumAcc virtualAll,
        AlbumAcc virtualTyped
    ) {
        List<String> cols = new ArrayList<>();
        cols.add(MediaStore.MediaColumns._ID);
        cols.add(MediaStore.MediaColumns.MIME_TYPE);
        cols.add(MediaStore.MediaColumns.DATE_ADDED);
        cols.add(MediaStore.MediaColumns.BUCKET_ID);
        cols.add(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            cols.add(MediaStore.MediaColumns.RELATIVE_PATH);
        }

        String sortOrder = MediaStore.MediaColumns.DATE_ADDED + " DESC";
        try (Cursor c = resolver.query(collection, cols.toArray(new String[0]), null, null, sortOrder)) {
            if (c == null) return;
            int idIdx = c.getColumnIndex(MediaStore.MediaColumns._ID);
            int mimeIdx = c.getColumnIndex(MediaStore.MediaColumns.MIME_TYPE);
            int dateIdx = c.getColumnIndex(MediaStore.MediaColumns.DATE_ADDED);
            int bucketIdIdx = c.getColumnIndex(MediaStore.MediaColumns.BUCKET_ID);
            int bucketNameIdx = c.getColumnIndex(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME);
            int relIdx = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? c.getColumnIndex(MediaStore.MediaColumns.RELATIVE_PATH)
                : -1;

            while (c.moveToNext()) {
                if (idIdx < 0) continue;
                long id = c.getLong(idIdx);
                String mime = mimeIdx >= 0 ? c.getString(mimeIdx) : (mediaType.equals("video") ? "video/mp4" : "image/jpeg");
                long dateSec = dateIdx >= 0 ? c.getLong(dateIdx) : 0L;
                long dateMs = dateSec > 10_000_000_000L ? dateSec : dateSec * 1000L;
                String bucketId = bucketIdIdx >= 0 ? c.getString(bucketIdIdx) : null;
                String bucketName = bucketNameIdx >= 0 ? c.getString(bucketNameIdx) : null;
                String relPath = relIdx >= 0 ? c.getString(relIdx) : null;

                String name = safeAlbumName(bucketName, relPath);
                String key = (bucketId != null && !bucketId.trim().isEmpty())
                    ? bucketId.trim()
                    : name.toLowerCase(Locale.US);

                AlbumAcc acc = albums.get(key);
                if (acc == null) {
                    acc = new AlbumAcc();
                    acc.id = key;
                    acc.name = name;
                    acc.count = 0;
                    acc.latestDateMs = dateMs;
                    acc.coverId = id;
                    acc.coverMediaType = mediaType;
                    acc.coverMimeType = mime != null ? mime : "";
                    albums.put(key, acc);
                }
                acc.count += 1;
                if (dateMs > acc.latestDateMs) {
                    acc.latestDateMs = dateMs;
                    acc.coverId = id;
                    acc.coverMediaType = mediaType;
                    acc.coverMimeType = mime != null ? mime : "";
                }

                if (virtualAll != null) {
                    virtualAll.count += 1;
                    if (dateMs >= virtualAll.latestDateMs || virtualAll.coverId == 0L) {
                        virtualAll.latestDateMs = dateMs;
                        virtualAll.coverId = id;
                        virtualAll.coverMediaType = mediaType;
                        virtualAll.coverMimeType = mime != null ? mime : "";
                    }
                }
                if (virtualTyped != null) {
                    virtualTyped.count += 1;
                    if (dateMs >= virtualTyped.latestDateMs || virtualTyped.coverId == 0L) {
                        virtualTyped.latestDateMs = dateMs;
                        virtualTyped.coverId = id;
                        virtualTyped.coverMediaType = mediaType;
                        virtualTyped.coverMimeType = mime != null ? mime : "";
                    }
                }
            }
        } catch (SecurityException ignored) {
            // Handled cleanly via returned empty albums / permission state
        } catch (Exception ignored) {
            // Skip unreadable volume gracefully
        }
    }

    private JSObject albumToJson(AlbumAcc acc, String bucketType) {
        JSObject obj = new JSObject();
        obj.put("id", acc.id);
        obj.put("name", acc.name);
        obj.put("count", acc.count);
        obj.put("coverId", String.valueOf(acc.coverId));
        obj.put("coverMediaType", acc.coverMediaType != null ? acc.coverMediaType : "image");
        obj.put("coverMimeType", acc.coverMimeType != null ? acc.coverMimeType : "");
        obj.put("bucketType", bucketType);
        return obj;
    }

    @PluginMethod
    public void getAlbums(PluginCall call) {
        String mediaType = call.getString("mediaType", "both");
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }

        queryExecutor.execute(() -> {
            try {
                ContentResolver resolver = ctx.getContentResolver();
                Map<String, AlbumAcc> bucketMap = new HashMap<>();

                AlbumAcc virtualAll = new AlbumAcc();
                virtualAll.id = "__all__";
                virtualAll.name = "Recents";

                AlbumAcc virtualPhotos = new AlbumAcc();
                virtualPhotos.id = "__photos__";
                virtualPhotos.name = "All Photos";

                AlbumAcc virtualVideos = new AlbumAcc();
                virtualVideos.id = "__videos__";
                virtualVideos.name = "All Videos";

                boolean wantsImages = !"video".equals(mediaType);
                boolean wantsVideos = !"image".equals(mediaType);

                if (wantsImages) {
                    scanAlbumsForCollection(
                        resolver,
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        "image",
                        bucketMap,
                        virtualAll,
                        virtualPhotos
                    );
                }
                if (wantsVideos) {
                    scanAlbumsForCollection(
                        resolver,
                        MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                        "video",
                        bucketMap,
                        virtualAll,
                        virtualVideos
                    );
                }

                List<AlbumAcc> sortedBuckets = new ArrayList<>(bucketMap.values());
                Collections.sort(sortedBuckets, (a, b) -> {
                    int pa = albumPriority(a.name);
                    int pb = albumPriority(b.name);
                    if (pa != pb) return Integer.compare(pa, pb);
                    int cmpCount = Integer.compare(b.count, a.count);
                    if (cmpCount != 0) return cmpCount;
                    return a.name.compareToIgnoreCase(b.name);
                });

                JSArray arr = new JSArray();
                if (virtualAll.count > 0 || "both".equals(mediaType)) {
                    arr.put(albumToJson(virtualAll, "virtual"));
                }
                if (wantsImages && wantsVideos && virtualPhotos.count > 0) {
                    arr.put(albumToJson(virtualPhotos, "virtual"));
                }
                if (wantsImages && wantsVideos && virtualVideos.count > 0) {
                    arr.put(albumToJson(virtualVideos, "virtual"));
                }
                for (AlbumAcc acc : sortedBuckets) {
                    if (acc.count > 0) {
                        arr.put(albumToJson(acc, "device"));
                    }
                }

                JSObject out = new JSObject();
                out.put("albums", arr);
                out.put("permissionStatus", resolveAccessLevel(mediaType));
                call.resolve(out);
            } catch (Exception e) {
                call.reject("Failed to read media albums: " + e.getMessage(), e);
            }
        });
    }

    private void queryItemsForCollection(
        ContentResolver resolver,
        Uri collection,
        String mediaType,
        String albumId,
        String searchLower,
        int maxFetch,
        List<RawMediaItem> target
    ) {
        List<String> cols = new ArrayList<>();
        cols.add(MediaStore.MediaColumns._ID);
        cols.add(MediaStore.MediaColumns.DISPLAY_NAME);
        cols.add(MediaStore.MediaColumns.MIME_TYPE);
        cols.add(MediaStore.MediaColumns.WIDTH);
        cols.add(MediaStore.MediaColumns.HEIGHT);
        cols.add(MediaStore.MediaColumns.SIZE);
        cols.add(MediaStore.MediaColumns.DATE_ADDED);
        cols.add(MediaStore.MediaColumns.BUCKET_ID);
        cols.add(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME);
        if ("video".equals(mediaType)) {
            cols.add(MediaStore.Video.VideoColumns.DURATION);
        }

        String selection = null;
        String[] selectionArgs = null;
        boolean filterByBucket = albumId != null
            && !albumId.isEmpty()
            && !albumId.equals("__all__")
            && !albumId.equals("__photos__")
            && !albumId.equals("__videos__");

        if (filterByBucket) {
            selection = MediaStore.MediaColumns.BUCKET_ID + " = ?";
            selectionArgs = new String[]{ albumId };
        }

        String sortOrder = MediaStore.MediaColumns.DATE_ADDED + " DESC";
        try (Cursor c = resolver.query(collection, cols.toArray(new String[0]), selection, selectionArgs, sortOrder)) {
            if (c == null) return;
            int idIdx = c.getColumnIndex(MediaStore.MediaColumns._ID);
            int nameIdx = c.getColumnIndex(MediaStore.MediaColumns.DISPLAY_NAME);
            int mimeIdx = c.getColumnIndex(MediaStore.MediaColumns.MIME_TYPE);
            int widthIdx = c.getColumnIndex(MediaStore.MediaColumns.WIDTH);
            int heightIdx = c.getColumnIndex(MediaStore.MediaColumns.HEIGHT);
            int sizeIdx = c.getColumnIndex(MediaStore.MediaColumns.SIZE);
            int dateIdx = c.getColumnIndex(MediaStore.MediaColumns.DATE_ADDED);
            int bucketIdIdx = c.getColumnIndex(MediaStore.MediaColumns.BUCKET_ID);
            int bucketNameIdx = c.getColumnIndex(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME);
            int durIdx = "video".equals(mediaType) ? c.getColumnIndex(MediaStore.Video.VideoColumns.DURATION) : -1;

            int matched = 0;
            while (c.moveToNext()) {
                if (idIdx < 0) continue;
                String name = nameIdx >= 0 ? c.getString(nameIdx) : "";
                if (name == null) name = "";
                if (!searchLower.isEmpty() && !name.toLowerCase(Locale.US).contains(searchLower)) {
                    continue;
                }
                RawMediaItem item = new RawMediaItem();
                item.id = c.getLong(idIdx);
                item.uri = ContentUris.withAppendedId(collection, item.id).toString();
                item.name = name.isEmpty() ? ("media_" + item.id) : name;
                String mime = mimeIdx >= 0 ? c.getString(mimeIdx) : null;
                item.mimeType = mime != null && !mime.isEmpty()
                    ? mime
                    : ("video".equals(mediaType) ? "video/mp4" : "image/jpeg");
                item.mediaType = mediaType;
                item.width = widthIdx >= 0 ? Math.max(0, c.getInt(widthIdx)) : 0;
                item.height = heightIdx >= 0 ? Math.max(0, c.getInt(heightIdx)) : 0;
                item.sizeBytes = sizeIdx >= 0 ? Math.max(0L, c.getLong(sizeIdx)) : 0L;
                long dateSec = dateIdx >= 0 ? c.getLong(dateIdx) : 0L;
                item.dateAddedMs = dateSec > 10_000_000_000L ? dateSec : dateSec * 1000L;
                item.durationMs = durIdx >= 0 ? Math.max(0L, c.getLong(durIdx)) : 0L;
                String bid = bucketIdIdx >= 0 ? c.getString(bucketIdIdx) : "";
                String bname = bucketNameIdx >= 0 ? c.getString(bucketNameIdx) : "";
                item.albumId = bid != null ? bid : "";
                item.albumName = bname != null ? bname : "Other";
                target.add(item);
                matched += 1;
                if (matched >= maxFetch) {
                    break;
                }
            }
        } catch (SecurityException ignored) {
            // Return empty safely
        } catch (Exception ignored) {
            // Skip gracefully
        }
    }

    @PluginMethod
    public void getMediaItems(PluginCall call) {
        String albumId = call.getString("albumId", "__all__");
        String mediaType = call.getString("mediaType", "both");
        String sortBy = call.getString("sortBy", "newest");
        String search = call.getString("search", "");
        int limit = Math.max(12, Math.min(180, call.getInt("limit", 60)));
        int offset = Math.max(0, call.getInt("offset", 0));

        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }

        queryExecutor.execute(() -> {
            try {
                ContentResolver resolver = ctx.getContentResolver();
                String searchLower = search == null ? "" : search.trim().toLowerCase(Locale.US);

                boolean includeImages = !"video".equals(mediaType) && !"__videos__".equals(albumId);
                boolean includeVideos = !"image".equals(mediaType) && !"__photos__".equals(albumId);

                // Fetch generous bounded window to merge Images + Videos accurately without loading full bitmaps
                int maxPerCollection = Math.min(1200, Math.max(offset + limit + 120, 400));
                if (!"newest".equals(sortBy) || !searchLower.isEmpty()) {
                    maxPerCollection = 1500;
                }

                List<RawMediaItem> all = new ArrayList<>();
                if (includeImages) {
                    queryItemsForCollection(
                        resolver,
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        "image",
                        albumId,
                        searchLower,
                        maxPerCollection,
                        all
                    );
                }
                if (includeVideos) {
                    queryItemsForCollection(
                        resolver,
                        MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                        "video",
                        albumId,
                        searchLower,
                        maxPerCollection,
                        all
                    );
                }

                Comparator<RawMediaItem> cmp;
                if ("oldest".equals(sortBy)) {
                    cmp = (a, b) -> Long.compare(a.dateAddedMs, b.dateAddedMs);
                } else if ("largest".equals(sortBy)) {
                    cmp = (a, b) -> Long.compare(b.sizeBytes, a.sizeBytes);
                } else if ("name".equals(sortBy)) {
                    cmp = (a, b) -> a.name.compareToIgnoreCase(b.name);
                } else {
                    cmp = (a, b) -> Long.compare(b.dateAddedMs, a.dateAddedMs);
                }
                Collections.sort(all, cmp);

                int total = all.size();
                int from = Math.min(offset, total);
                int to = Math.min(offset + limit, total);

                JSArray itemsArr = new JSArray();
                for (int i = from; i < to; i += 1) {
                    RawMediaItem it = all.get(i);
                    JSObject obj = new JSObject();
                    obj.put("id", String.valueOf(it.id));
                    obj.put("uri", it.uri);
                    obj.put("name", it.name);
                    obj.put("mimeType", it.mimeType);
                    obj.put("mediaType", it.mediaType);
                    obj.put("width", it.width);
                    obj.put("height", it.height);
                    obj.put("durationMs", it.durationMs);
                    obj.put("sizeBytes", it.sizeBytes);
                    obj.put("dateAddedMs", it.dateAddedMs);
                    obj.put("albumId", it.albumId);
                    obj.put("albumName", it.albumName);
                    itemsArr.put(obj);
                }

                JSObject out = new JSObject();
                out.put("items", itemsArr);
                out.put("total", total);
                out.put("hasMore", to < total);
                call.resolve(out);
            } catch (Exception e) {
                call.reject("Failed to load media items: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void getThumbnail(PluginCall call) {
        String idStr = call.getString("id", "");
        String mediaType = call.getString("mediaType", "image");
        int size = Math.max(96, Math.min(400, call.getInt("size", 240)));

        Context ctx = getContext();
        if (ctx == null || idStr == null || idStr.isEmpty()) {
            JSObject empty = new JSObject();
            empty.put("dataUrl", "");
            call.resolve(empty);
            return;
        }

        final long mediaId;
        try {
            mediaId = Long.parseLong(idStr);
        } catch (NumberFormatException e) {
            JSObject empty = new JSObject();
            empty.put("dataUrl", "");
            call.resolve(empty);
            return;
        }

        thumbExecutor.execute(() -> {
            Bitmap bmp = null;
            try {
                ContentResolver resolver = ctx.getContentResolver();
                Uri base = "video".equals(mediaType)
                    ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                Uri uri = ContentUris.withAppendedId(base, mediaId);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    bmp = resolver.loadThumbnail(uri, new Size(size, size), new CancellationSignal());
                } else {
                    if ("video".equals(mediaType)) {
                        bmp = MediaStore.Video.Thumbnails.getThumbnail(
                            resolver,
                            mediaId,
                            MediaStore.Video.Thumbnails.MINI_KIND,
                            null
                        );
                    } else {
                        bmp = MediaStore.Images.Thumbnails.getThumbnail(
                            resolver,
                            mediaId,
                            MediaStore.Images.Thumbnails.MINI_KIND,
                            null
                        );
                    }
                    if (bmp != null && (bmp.getWidth() > size || bmp.getHeight() > size)) {
                        bmp = ThumbnailUtils.extractThumbnail(bmp, size, size);
                    }
                }

                if (bmp == null) {
                    JSObject empty = new JSObject();
                    empty.put("dataUrl", "");
                    call.resolve(empty);
                    return;
                }

                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, 72, baos);
                byte[] jpeg = baos.toByteArray();
                String b64 = Base64.encodeToString(jpeg, Base64.NO_WRAP);

                JSObject out = new JSObject();
                out.put("dataUrl", "data:image/jpeg;base64," + b64);
                call.resolve(out);
            } catch (Exception ignored) {
                JSObject empty = new JSObject();
                empty.put("dataUrl", "");
                call.resolve(empty);
            } finally {
                if (bmp != null && !bmp.isRecycled()) {
                    bmp.recycle();
                }
            }
        });
    }

    private File getPickerCacheDir(Context ctx) {
        File dir = new File(ctx.getCacheDir(), CACHE_SUBDIR);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        // Opportunistic cleanup of temp files older than 24h
        long cutoff = System.currentTimeMillis() - (24L * 60L * 60L * 1000L);
        File[] files = dir.listFiles();
        if (files != null) {
            for (File f : files) {
                if (f.isFile() && f.lastModified() < cutoff) {
                    //noinspection ResultOfMethodCallIgnored
                    f.delete();
                }
            }
        }
        return dir;
    }

    private String sanitizeFilename(String raw, String fallbackExt) {
        String safe = raw == null ? "" : raw.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (safe.isEmpty()) {
            return "media_" + System.currentTimeMillis() + "." + fallbackExt;
        }
        return safe;
    }

    private JSObject copyUriToCacheJson(Context ctx, Uri uri, String fallbackMediaType) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        String mimeType = resolver.getType(uri);
        String name = null;
        long sizeBytes = 0L;

        try (Cursor c = resolver.query(
            uri,
            new String[]{ OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE },
            null,
            null,
            null
        )) {
            if (c != null && c.moveToFirst()) {
                int nIdx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                int sIdx = c.getColumnIndex(OpenableColumns.SIZE);
                if (nIdx >= 0) name = c.getString(nIdx);
                if (sIdx >= 0) sizeBytes = Math.max(0L, c.getLong(sIdx));
            }
        } catch (Exception ignored) {
            // Proceed with fallbacks
        }

        boolean isVideo = (mimeType != null && mimeType.startsWith("video/"))
            || "video".equals(fallbackMediaType);
        String ext = isVideo ? "mp4" : "jpg";
        if (mimeType == null || mimeType.isEmpty()) {
            mimeType = isVideo ? "video/mp4" : "image/jpeg";
        }
        String safeName = sanitizeFilename(name, ext);
        String uniqueName = System.currentTimeMillis() + "_" + safeName;
        File outFile = new File(getPickerCacheDir(ctx), uniqueName);

        long copied = 0L;
        try (InputStream in = resolver.openInputStream(uri);
             FileOutputStream out = new FileOutputStream(outFile)) {
            if (in == null) {
                throw new Exception("Unable to open selected media stream");
            }
            byte[] buf = new byte[16384];
            int len;
            while ((len = in.read(buf)) != -1) {
                out.write(buf, 0, len);
                copied += len;
            }
            out.flush();
        }

        JSObject obj = new JSObject();
        obj.put("filePath", outFile.getAbsolutePath());
        obj.put("uri", uri.toString());
        obj.put("name", safeName);
        obj.put("mimeType", mimeType);
        obj.put("mediaType", isVideo ? "video" : "image");
        obj.put("sizeBytes", sizeBytes > 0L ? sizeBytes : copied);
        return obj;
    }

    @PluginMethod
    public void resolveMediaFile(PluginCall call) {
        String idStr = call.getString("id", "");
        String mediaType = call.getString("mediaType", "image");
        Context ctx = getContext();
        if (ctx == null || idStr == null || idStr.isEmpty()) {
            call.reject("Invalid media identifier");
            return;
        }

        final long mediaId;
        try {
            mediaId = Long.parseLong(idStr);
        } catch (NumberFormatException e) {
            call.reject("Invalid numeric media ID");
            return;
        }

        queryExecutor.execute(() -> {
            try {
                Uri base = "video".equals(mediaType)
                    ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                Uri uri = ContentUris.withAppendedId(base, mediaId);
                JSObject obj = copyUriToCacheJson(ctx, uri, mediaType);
                call.resolve(obj);
            } catch (Exception e) {
                call.reject("Failed to prepare selected media: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void openSystemPhotoPicker(PluginCall call) {
        String mediaType = call.getString("mediaType", "both");
        boolean multiple = Boolean.TRUE.equals(call.getBoolean("multiple", false));
        int maxSelection = Math.max(1, Math.min(20, call.getInt("maxSelection", 10)));

        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent = new Intent(MediaStore.ACTION_PICK_IMAGES);
                if ("image".equals(mediaType)) {
                    intent.setType("image/*");
                } else if ("video".equals(mediaType)) {
                    intent.setType("video/*");
                }
                if (multiple && maxSelection > 1) {
                    int allowedMax = MediaStore.getPickImagesMaxLimit();
                    intent.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, Math.min(maxSelection, allowedMax));
                }
            } else {
                intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                if ("image".equals(mediaType)) {
                    intent.setType("image/*");
                } else if ("video".equals(mediaType)) {
                    intent.setType("video/*");
                } else {
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{ "image/*", "video/*" });
                }
                if (multiple) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
            }

            startActivityForResult(call, intent, "onSystemPickerResult");
        } catch (Exception e) {
            call.reject("Unable to open system photo picker: " + e.getMessage(), e);
        }
    }

    @ActivityCallback
    private void onSystemPickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("Context unavailable");
            return;
        }
        String mediaType = call.getString("mediaType", "both");
        int maxSelection = Math.max(1, Math.min(20, call.getInt("maxSelection", 10)));

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject empty = new JSObject();
            empty.put("files", new JSArray());
            empty.put("cancelled", true);
            call.resolve(empty);
            return;
        }

        Intent data = result.getData();
        List<Uri> uris = new ArrayList<>();
        ClipData clip = data.getClipData();
        if (clip != null) {
            for (int i = 0; i < clip.getItemCount() && uris.size() < maxSelection; i += 1) {
                Uri u = clip.getItemAt(i).getUri();
                if (u != null) uris.add(u);
            }
        } else if (data.getData() != null) {
            uris.add(data.getData());
        }

        queryExecutor.execute(() -> {
            try {
                JSArray arr = new JSArray();
                for (Uri u : uris) {
                    arr.put(copyUriToCacheJson(ctx, u, mediaType));
                }
                JSObject out = new JSObject();
                out.put("files", arr);
                out.put("cancelled", false);
                call.resolve(out);
            } catch (Exception e) {
                call.reject("Failed to read picked media: " + e.getMessage(), e);
            }
        });
    }
}
