import { registerPlugin } from '@capacitor/core';

export interface PosterSaverPlugin {
  /** 保存 PNG 图片到系统相册，base64 不含 data:image/png;base64, 前缀 */
  saveImage(options: {
    base64: string;
    fileName?: string;
  }): Promise<{ saved: boolean; uri?: string; path?: string; fileName?: string }>;
}

const PosterSaver = registerPlugin<PosterSaverPlugin>('PosterSaver', {
  web: () => import('./PosterSaverPluginWeb').then((m) => new m.PosterSaverPluginWeb()),
});

export default PosterSaver;
