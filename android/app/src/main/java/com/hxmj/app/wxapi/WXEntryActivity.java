package com.hxmj.app.wxapi;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

import com.tencent.mm.opensdk.constants.ConstantsAPI;
import com.tencent.mm.opensdk.modelbase.BaseReq;
import com.tencent.mm.opensdk.modelbase.BaseResp;
import com.tencent.mm.opensdk.modelmsg.SendAuth;
import com.tencent.mm.opensdk.openapi.IWXAPI;
import com.tencent.mm.opensdk.openapi.IWXAPIEventHandler;
import com.tencent.mm.opensdk.openapi.WXAPIFactory;
import com.ttwel.app.WeChatAuthPlugin;

/**
 * 微信 SDK 回调入口。
 * 微信要求该类必须位于「应用包名.wxapi」目录下（本应用 applicationId = com.hxmj.app），
 * 且在 AndroidManifest 中声明 exported=true。
 */
public class WXEntryActivity extends Activity implements IWXAPIEventHandler {

    private IWXAPI api;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        api = WXAPIFactory.createWXAPI(this, WeChatAuthPlugin.WX_APP_ID, false);
        if (getIntent() != null) {
            api.handleIntent(getIntent(), this);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (api != null && intent != null) {
            api.handleIntent(intent, this);
        }
    }

    @Override
    public void onReq(BaseReq req) {
        // 本应用仅处理登录回调，暂不处理微信主动请求
    }

    @Override
    public void onResp(BaseResp resp) {
        if (resp != null
                && resp.getType() == ConstantsAPI.COMMAND_SENDAUTH
                && resp instanceof SendAuth.Resp) {
            SendAuth.Resp authResp = (SendAuth.Resp) resp;
            WeChatAuthPlugin.dispatchAuthResponse(authResp.errCode, authResp.code, authResp.state);
        }
        finish();
    }
}
