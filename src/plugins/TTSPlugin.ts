import { registerPlugin } from '@capacitor/core';

export interface TTSPlugin {
  speak(options: { text: string }): Promise<{ success: boolean }>;
  stop(): Promise<void>;
  cancel(): Promise<void>;
}

const TTSPlugin = registerPlugin<TTSPlugin>('TTSPlugin', {
  web: () => import('./TTSPluginWeb').then((m) => new m.TTSPluginWeb()),
});

export default TTSPlugin;
