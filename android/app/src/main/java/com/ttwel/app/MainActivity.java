package com.ttwel.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(JPushBridgePlugin.class);
        registerPlugin(CsjAdPlugin.class);
        registerPlugin(WeChatAuthPlugin.class);
        registerPlugin(PosterSaverPlugin.class);
        registerPlugin(TTSPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
