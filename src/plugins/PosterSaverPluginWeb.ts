import { WebPlugin } from '@capacitor/core';
import type { PosterSaverPlugin } from './PosterSaverPlugin';

export class PosterSaverPluginWeb extends WebPlugin implements PosterSaverPlugin {
  async saveImage(): Promise<{ saved: boolean }> {
    return Promise.reject(new Error('保存海报到相册仅支持 Android 原生端'));
  }
}
