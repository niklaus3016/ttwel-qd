package com.ttwel.app;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private long activeDownloadId = -1L;

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            Context ctx = getContext();
            PackageManager pm = ctx.getPackageManager();
            PackageInfo info = pm.getPackageInfo(ctx.getPackageName(), 0);
            JSObject ret = new JSObject();
            ret.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
            ret.put("versionName", info.versionName != null ? info.versionName : "1.0.0");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read app version: " + e.getMessage());
        }
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String downloadUrl = call.getString("downloadUrl", "");
        String versionName = call.getString("versionName", "latest");

        if (downloadUrl == null || (!downloadUrl.startsWith("https://") && !downloadUrl.startsWith("http://"))) {
            call.reject("Invalid APK download URL");
            return;
        }

        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
            emitProgress(0, "permission_required", "请在系统设置中允许安装来自天天520的应用");
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + ctx.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("message", "需要先授权安装未知应用权限");
            call.resolve(ret);
            return;
        }

        try {
            String safeVer = versionName.replaceAll("[^0-9A-Za-z._-]", "");
            String fileName = "tiantian520-v" + safeVer + ".apk";
            File targetDir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            File targetFile = new File(targetDir, fileName);
            if (targetFile.exists()) {
                // Remove stale APK before redownloading
                targetFile.delete();
            }

            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(downloadUrl));
            req.setTitle("天天520 v" + safeVer);
            req.setDescription("正在下载新版安装包…");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE);
            req.setMimeType("application/vnd.android.package-archive");
            req.setDestinationInExternalFilesDir(ctx, Environment.DIRECTORY_DOWNLOADS, fileName);

            activeDownloadId = dm.enqueue(req);
            emitProgress(2, "downloading", "开始下载新版安装包…");
            pollDownloadProgress(dm, activeDownloadId, targetFile);

            JSObject ret = new JSObject();
            ret.put("started", true);
            call.resolve(ret);
        } catch (Exception e) {
            emitProgress(0, "failed", "下载启动失败：" + e.getMessage());
            call.reject("APK download failed: " + e.getMessage());
        }
    }

    private void pollDownloadProgress(DownloadManager dm, long downloadId, File apkFile) {
        mainHandler.postDelayed(() -> {
            DownloadManager.Query query = new DownloadManager.Query().setFilterById(downloadId);
            try (Cursor cursor = dm.query(query)) {
                if (cursor == null || !cursor.moveToFirst()) {
                    emitProgress(0, "failed", "下载任务已取消");
                    return;
                }
                int statusIdx = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS);
                int bytesIdx = cursor.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR);
                int totalIdx = cursor.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES);

                int status = cursor.getInt(statusIdx);
                long downloaded = cursor.getLong(bytesIdx);
                long total = cursor.getLong(totalIdx);

                if (status == DownloadManager.STATUS_RUNNING || status == DownloadManager.STATUS_PENDING) {
                    int pct = total > 0 ? (int) Math.min(99, (downloaded * 100L) / total) : 5;
                    emitProgress(pct, "downloading", "正在下载安装包 " + pct + "%");
                    pollDownloadProgress(dm, downloadId, apkFile);
                } else if (status == DownloadManager.STATUS_SUCCESSFUL) {
                    emitProgress(100, "installing", "下载完成，正在调起系统安装…");
                    launchApkInstaller(apkFile);
                } else {
                    emitProgress(0, "failed", "安装包下载失败，请检查网络后重试");
                }
            } catch (Exception e) {
                emitProgress(0, "failed", "下载状态检测异常：" + e.getMessage());
            }
        }, 350);
    }

    private void launchApkInstaller(File apkFile) {
        try {
            Context ctx = getContext();
            Uri apkUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                apkFile
            );
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(intent);
            emitProgress(100, "completed", "已调起系统安装界面");
        } catch (Exception e) {
            emitProgress(100, "failed", "调起安装器失败：" + e.getMessage());
        }
    }

    private void emitProgress(int progress, String status, String message) {
        JSObject payload = new JSObject();
        payload.put("progress", progress);
        payload.put("status", status);
        payload.put("message", message);
        notifyListeners("downloadProgress", payload);
    }
}
