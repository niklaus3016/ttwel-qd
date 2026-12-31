package com.ttwel.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.tencent.mm.opensdk.modelbase.BaseResp;
import com.tencent.mm.opensdk.modelmsg.SendAuth;
import com.tencent.mm.opensdk.openapi.IWXAPI;
import com.tencent.mm.opensdk.openapi.WXAPIFactory;

import java.util.UUID;

/**
 * 微信开放平台登录（Android 原生桥接插件）。
 *
 * 流程：
 * 1. JS 调用 login() -> 构造 SendAuth.Req(scope=snsapi_userinfo) 拉起微信授权；
 * 2. 微信回调 WXEntryActivity（包名 com.hxmj.app.wxapi）-> onResp 回传 code；
 * 3. WXEntryActivity 调用 dispatchAuthResponse() 将结果回传给本插件 -> resolve JS Promise；
 * 4. JS 将 code 发给业务后端，由后端用 AppSecret 换取 access_token / openid / 用户信息。
 */
@CapacitorPlugin(name = "WeChatAuth")
public class WeChatAuthPlugin extends Plugin {

    private static final String TAG = "WeChatAuthPlugin";

    /** 微信开放平台移动应用 AppID（回序梦境 / 天天520，包名 com.hxmj.app） */
    public static final String WX_APP_ID = "wx08421f89a643e310";

    private static final long AUTH_TIMEOUT_MS = 5 * 60 * 1000L;

    private static WeChatAuthPlugin activeInstance;

    private IWXAPI wxApi;
    private PluginCall pendingCall;
    private String pendingState;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable timeoutRunnable;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
        ensureApi();
    }

    @Override
    protected void handleOnDestroy() {
        clearPending();
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    private void ensureApi() {
        if (wxApi != null) return;
        try {
            Context ctx = getContext().getApplicationContext();
            wxApi = WXAPIFactory.createWXAPI(ctx, WX_APP_ID, true);
            wxApi.registerApp(WX_APP_ID);
        } catch (Exception e) {
            Log.e(TAG, "初始化微信 SDK 失败", e);
        }
    }

    @PluginMethod
    public void isWeChatInstalled(PluginCall call) {
        ensureApi();
        boolean installed = false;
        try {
            installed = wxApi != null && wxApi.isWXAppInstalled();
        } catch (Exception e) {
            Log.w(TAG, "检测微信客户端失败: " + e.getMessage());
        }
        JSObject ret = new JSObject();
        ret.put("installed", installed);
        call.resolve(ret);
    }

    @PluginMethod
    public void login(PluginCall call) {
        ensureApi();
        if (wxApi == null) {
            call.reject("微信 SDK 初始化失败", "WECHAT_SDK_NOT_READY");
            return;
        }
        boolean installed;
        try {
            installed = wxApi.isWXAppInstalled();
        } catch (Exception e) {
            installed = false;
        }
        if (!installed) {
            call.reject("请先安装微信客户端后再登录", "WECHAT_NOT_INSTALLED");
            return;
        }
        if (pendingCall != null) {
            call.reject("微信授权正在进行中，请稍候", "WECHAT_AUTH_IN_PROGRESS");
            return;
        }

        String state = call.getString("state");
        if (state == null || state.isEmpty()) {
            state = UUID.randomUUID().toString().replace("-", "");
        }
        final String reqState = state;
        pendingCall = call;
        pendingState = reqState;

        clearTimeout();
        timeoutRunnable = new Runnable() {
            @Override
            public void run() {
                if (pendingCall == call) {
                    PluginCall c = pendingCall;
                    clearPending();
                    c.reject("微信授权超时，请重试", "WECHAT_AUTH_TIMEOUT");
                }
            }
        };
        mainHandler.postDelayed(timeoutRunnable, AUTH_TIMEOUT_MS);

        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    SendAuth.Req req = new SendAuth.Req();
                    req.scope = "snsapi_userinfo";
                    req.state = reqState;
                    boolean sent = wxApi.sendReq(req);
                    if (!sent && pendingCall == call) {
                        PluginCall c = pendingCall;
                        clearPending();
                        c.reject("拉起微信失败，请确认已安装微信客户端", "WECHAT_SEND_REQ_FAILED");
                    }
                } catch (Exception e) {
                    Log.e(TAG, "拉起微信授权失败", e);
                    if (pendingCall == call) {
                        PluginCall c = pendingCall;
                        clearPending();
                        c.reject("拉起微信失败，请重试", "WECHAT_SEND_REQ_FAILED");
                    }
                }
            }
        });
    }

    /** 由 WXEntryActivity 在微信回调后调用 */
    public static void dispatchAuthResponse(int errCode, String code, String state) {
        WeChatAuthPlugin inst = activeInstance;
        if (inst == null) {
            Log.w(TAG, "微信回调到达时插件实例不存在，errCode=" + errCode);
            return;
        }
        inst.handleAuthResponse(errCode, code, state);
    }

    private void handleAuthResponse(final int errCode, final String code, final String state) {
        mainHandler.post(new Runnable() {
            @Override
            public void run() {
                PluginCall call = pendingCall;
                String expectedState = pendingState;
                clearPending();
                if (call == null) {
                    Log.w(TAG, "收到微信回调但无待处理登录请求，errCode=" + errCode);
                    return;
                }
                if (expectedState != null && !expectedState.isEmpty()
                        && state != null && !state.isEmpty()
                        && !expectedState.equals(state)) {
                    call.reject("微信授权校验失败，请重试", "WECHAT_STATE_MISMATCH");
                    return;
                }
                if (errCode == BaseResp.ErrCode.ERR_OK) {
                    if (code == null || code.isEmpty()) {
                        call.reject("未获取到微信授权 code，请重试", "WECHAT_AUTH_FAILED");
                        return;
                    }
                    JSObject ret = new JSObject();
                    ret.put("code", code);
                    ret.put("state", state == null ? "" : state);
                    ret.put("errCode", errCode);
                    call.resolve(ret);
                } else if (errCode == BaseResp.ErrCode.ERR_USER_CANCEL) {
                    call.reject("已取消微信登录", "WECHAT_USER_CANCEL");
                } else if (errCode == BaseResp.ErrCode.ERR_AUTH_DENIED) {
                    call.reject("您已拒绝微信授权", "WECHAT_AUTH_DENIED");
                } else {
                    call.reject("微信授权失败（errCode=" + errCode + "）", "WECHAT_AUTH_FAILED");
                }
            }
        });
    }

    private void clearTimeout() {
        if (timeoutRunnable != null) {
            mainHandler.removeCallbacks(timeoutRunnable);
            timeoutRunnable = null;
        }
    }

    private void clearPending() {
        clearTimeout();
        pendingCall = null;
        pendingState = null;
    }
}
