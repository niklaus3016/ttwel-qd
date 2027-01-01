import { WebPlugin } from '@capacitor/core';
import type { WeChatAuthPlugin } from './WeChatAuthPlugin';

export class WeChatAuthPluginWeb extends WebPlugin implements WeChatAuthPlugin {
  async isWeChatInstalled(): Promise<{ installed: boolean }> {
    return { installed: false };
  }

  async login(): Promise<{ code: string; state: string; errCode: number }> {
    return Promise.reject(new Error('微信登录仅支持 Android 原生端'));
  }

  async shareImage(): Promise<{ shared: boolean; scene: string }> {
    return Promise.reject(new Error('微信分享仅支持 Android 原生端'));
  }
}
