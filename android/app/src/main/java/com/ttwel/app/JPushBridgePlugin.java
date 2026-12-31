package com.ttwel.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

/**
 * 极光推送（JPush）Capacitor 原生桥接插件。
 *
 * 接入步骤：
 * 1. 在 android/app/build.gradle 取消注释极光 SDK 依赖并填入 JPUSH_APPKEY 及厂商通道参数；
 * 2. 在本类 initJPush / setAlias / deleteAlias / setTags 的 TODO 处取消注释 JPushInterface 调用；
 * 3. 在你的 JPushMessageReceiver 的 onNotifyMessageArrived / onNotifyMessageOpened 中调用：
 *      JPushBridgePlugin.dispatchNotificationReceived(msgId, title, content, extrasJson);
 *      JPushBridgePlugin.dispatchNotificationOpened(msgId, title, content, extrasJson);
 */
@CapacitorPlugin(
    name = "JPushBridge",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class JPushBridgePlugin extends Plugin {

    private static JPushBridgePlugin activeInstance;
    private static JSObject pendingOpenedNotification;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
        if (pendingOpenedNotification != null) {
            notifyListeners("notificationOpened", pendingOpenedNotification, true);
            pendingOpenedNotification = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void initJPush(PluginCall call) {
        Context ctx = getContext();
        // TODO(JPush): 取消以下注释启用极光 SDK 初始化
        // cn.jpush.android.api.JPushInterface.setDebugMode(BuildConfig.DEBUG);
        // cn.jpush.android.api.JPushInterface.init(ctx.getApplicationContext());
        // String rid = cn.jpush.android.api.JPushInterface.getRegistrationID(ctx.getApplicationContext());

        String rid = "";
        boolean sdkConnected = false;

        if (rid == null || rid.isEmpty()) {
            rid = "jpush_pending_" + Build.BRAND.toLowerCase();
        } else {
            sdkConnected = true;
        }

        JSObject ret = new JSObject();
        ret.put("registrationId", rid);
        ret.put("permissionGranted", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
        ret.put("vendor", Build.MANUFACTURER != null ? Build.MANUFACTURER.toUpperCase() : "ANDROID");
        ret.put("sdkConnected", sdkConnected);
        call.resolve(ret);
    }

    @PluginMethod
    public void getRegistrationId(PluginCall call) {
        // TODO(JPush): String rid = cn.jpush.android.api.JPushInterface.getRegistrationID(getContext().getApplicationContext());
        String rid = "jpush_pending_" + Build.BRAND.toLowerCase();
        JSObject ret = new JSObject();
        ret.put("registrationId", rid);
        ret.put("vendor", Build.MANUFACTURER != null ? Build.MANUFACTURER.toUpperCase() : "ANDROID");
        call.resolve(ret);
    }

    @PluginMethod
    public void setAlias(PluginCall call) {
        String alias = call.getString("alias", "");
        if (alias != null && !alias.isEmpty()) {
            // TODO(JPush): cn.jpush.android.api.JPushInterface.setAlias(getContext().getApplicationContext(), 1001, alias);
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteAlias(PluginCall call) {
        // TODO(JPush): cn.jpush.android.api.JPushInterface.deleteAlias(getContext().getApplicationContext(), 1002);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setTags(PluginCall call) {
        JSArray arr = call.getArray("tags");
        Set<String> tagSet = new HashSet<>();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                String tag = arr.optString(i, "");
                if (!tag.isEmpty()) tagSet.add(tag);
            }
        }
        if (!tagSet.isEmpty()) {
            // TODO(JPush): cn.jpush.android.api.JPushInterface.setTags(getContext().getApplicationContext(), 1003, tagSet);
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
                return;
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(ret);
    }

    @PermissionCallback
    private void onNotificationPermissionResult(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent intent = new Intent();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
            } else {
                intent.setAction("android.settings.APP_NOTIFICATION_SETTINGS");
                intent.putExtra("app_package", ctx.getPackageName());
                intent.putExtra("app_uid", ctx.getApplicationInfo().uid);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to open notification settings: " + e.getMessage());
        }
    }

    public static void dispatchNotificationReceived(
        String msgId,
        String title,
        String content,
        String extrasJson
    ) {
        JSObject payload = buildPayload(msgId, title, content, extrasJson);
        if (activeInstance != null) {
            activeInstance.notifyListeners("notificationReceived", payload, true);
        }
    }

    public static void dispatchNotificationOpened(
        String msgId,
        String title,
        String content,
        String extrasJson
    ) {
        JSObject payload = buildPayload(msgId, title, content, extrasJson);
        if (activeInstance != null) {
            activeInstance.notifyListeners("notificationOpened", payload, true);
        } else {
            pendingOpenedNotification = payload;
        }
    }

    private static JSObject buildPayload(
        String msgId,
        String title,
        String content,
        String extrasJson
    ) {
        JSObject obj = new JSObject();
        obj.put("msgId", msgId != null ? msgId : String.valueOf(System.currentTimeMillis()));
        obj.put("title", title != null ? title : "天天520");
        obj.put("content", content != null ? content : "");
        obj.put("receivedAt", System.currentTimeMillis());
        if (extrasJson != null && !extrasJson.isEmpty()) {
            try {
                obj.put("extras", JSObject.fromJSONObject(new JSONObject(extrasJson)));
            } catch (Exception ignored) {
                // Ignore malformed extras
            }
        }
        return obj;
    }
}
