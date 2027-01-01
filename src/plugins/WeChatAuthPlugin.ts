import { registerPlugin } from '@capacitor/core';

export interface WeChatAuthPlugin {
  /** 检测手机是否安装微信客户端 */
  isWeChatInstalled(): Promise<{ installed: boolean }>;
  /** 拉起微信授权登录，resolve 返回微信授权临时票据 code（有效期 10 分钟，一次性） */
  login(options?: { state?: string }): Promise<{ code: string; state: string; errCode: number }>;
  /** 分享海报图片到微信好友（session）或朋友圈（timeline） */
  shareImage(options: {
    base64: string;
    scene?: 'session' | 'timeline';
  }): Promise<{ shared: boolean; scene: string }>;
}

const WeChatAuth = registerPlugin<WeChatAuthPlugin>('WeChatAuth', {
  web: () => import('./WeChatAuthPluginWeb').then((m) => new m.WeChatAuthPluginWeb()),
});

export default WeChatAuth;
