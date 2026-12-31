import { WebPlugin } from '@capacitor/core';
import type { TTSPlugin } from './TTSPlugin';

export class TTSPluginWeb extends WebPlugin implements TTSPlugin {
  async speak(options: { text: string }): Promise<{ success: boolean }> {
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        return { success: false };
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(options.text);
      utterance.lang = 'zh-CN';
      utterance.rate = 1.0;
      utterance.pitch = 1.2;
      utterance.volume = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find((v) => v.lang.includes('zh'));
      if (zhVoice) utterance.voice = zhVoice;
      window.speechSynthesis.speak(utterance);
      return { success: true };
    } catch (e) {
      console.warn('Web TTS 播放失败:', e);
      return { success: false };
    }
  }

  async stop(): Promise<void> {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  async cancel(): Promise<void> {
    await this.stop();
  }
}
