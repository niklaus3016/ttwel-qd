package com.ttwel.app;

import android.Manifest;
import android.content.ContentValues;
import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;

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
import java.io.IOException;
import java.io.OutputStream;

/**
 * 保存邀请海报到系统相册。
 * Android 10+ 使用 MediaStore（无需存储权限）；Android 9 及以下申请 WRITE_EXTERNAL_STORAGE。
 */
@CapacitorPlugin(
        name = "PosterSaver",
        permissions = @Permission(
                strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE },
                alias = "storage"
        )
)
public class PosterSaverPlugin extends Plugin {

    private static final String TAG = "PosterSaverPlugin";

    private byte[] pendingBytes;
    private String pendingFileName;

    @PluginMethod
    public void saveImage(PluginCall call) {
        String base64 = call.getString("base64");
        String fileName = call.getString("fileName", "tt520_poster.png");
        if (base64 == null || base64.trim().isEmpty()) {
            call.reject("缺少海报图片数据", "POSTER_EMPTY");
            return;
        }
        int comma = base64.indexOf(',');
        if (base64.startsWith("data:") && comma >= 0) {
            base64 = base64.substring(comma + 1);
        }
        final byte[] bytes;
        try {
            bytes = Base64.decode(base64, Base64.DEFAULT);
        } catch (Exception e) {
            call.reject("海报图片解析失败", "POSTER_DECODE_FAILED");
            return;
        }
        if (bytes.length == 0) {
            call.reject("海报图片数据为空", "POSTER_EMPTY");
            return;
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                && getPermissionState("storage") != PermissionState.GRANTED) {
            pendingBytes = bytes;
            pendingFileName = fileName;
            requestPermissionForAlias("storage", call, "storagePermissionCallback");
            return;
        }
        saveToGallery(call, bytes, fileName);
    }

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        byte[] bytes = pendingBytes;
        String fileName = pendingFileName;
        pendingBytes = null;
        pendingFileName = null;
        if (getPermissionState("storage") == PermissionState.GRANTED && bytes != null) {
            saveToGallery(call, bytes, fileName);
        } else {
            call.reject("需要相册存储权限才能保存海报", "STORAGE_PERMISSION_DENIED");
        }
    }

    private void saveToGallery(PluginCall call, byte[] bytes, String fileName) {
        String safeName = fileName == null || fileName.trim().isEmpty()
                ? "tt520_poster.png"
                : fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
        if (!safeName.toLowerCase().endsWith(".png")) {
            safeName = safeName + ".png";
        }

        try {
            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(
                        MediaStore.Images.Media.RELATIVE_PATH,
                        Environment.DIRECTORY_PICTURES + "/天天520"
                );
                values.put(MediaStore.Images.Media.IS_PENDING, 1);

                Uri uri = ctx.getContentResolver().insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        values
                );
                if (uri == null) {
                    call.reject("保存到相册失败", "POSTER_SAVE_FAILED");
                    return;
                }
                OutputStream os = null;
                try {
                    os = ctx.getContentResolver().openOutputStream(uri);
                    if (os == null) {
                        throw new IOException("openOutputStream returned null");
                    }
                    os.write(bytes);
                    os.flush();
                } finally {
                    if (os != null) {
                        try {
                            os.close();
                        } catch (IOException ignored) {
                            // ignore
                        }
                    }
                }
                values.clear();
                values.put(MediaStore.Images.Media.IS_PENDING, 0);
                ctx.getContentResolver().update(uri, values, null, null);

                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("uri", uri.toString());
                ret.put("fileName", safeName);
                call.resolve(ret);
            } else {
                File dir = new File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                        "天天520"
                );
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("创建相册目录失败", "POSTER_SAVE_FAILED");
                    return;
                }
                File outFile = new File(dir, safeName);
                FileOutputStream fos = new FileOutputStream(outFile);
                try {
                    fos.write(bytes);
                    fos.flush();
                } finally {
                    fos.close();
                }
                MediaScannerConnection.scanFile(
                        ctx,
                        new String[]{ outFile.getAbsolutePath() },
                        new String[]{ "image/png" },
                        null
                );
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("path", outFile.getAbsolutePath());
                ret.put("fileName", safeName);
                call.resolve(ret);
            }
        } catch (Exception e) {
            Log.e(TAG, "保存海报到相册失败", e);
            call.reject("保存海报失败，请重试", "POSTER_SAVE_FAILED");
        }
    }
}
