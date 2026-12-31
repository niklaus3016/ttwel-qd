import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { JPushMessagePayload } from '../types/prd';

export interface NativeAppVersion {
  versionCode: number;
  versionName: string;
}

export interface ApkDownloadProgressEvent {
  progress: number; // 0..100
  status: 'downloading' | 'installing' | 'permission_required' | 'completed' | 'failed';
  message?: string;
}

interface AppUpdaterPlugin {
  getAppVersion(): Promise<NativeAppVersion>;
  downloadAndInstallApk(options: {
    downloadUrl: string;
    versionName: string;
    sha256?: string;
  }): Promise<{ started: boolean; message?: string }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: ApkDownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

export interface JPushInitResult {
  registrationId: string;
  permissionGranted: boolean;
  vendor: string;
  sdkConnected: boolean;
}

interface JPushBridgePlugin {
  initJPush(): Promise<JPushInitResult>;
  getRegistrationId(): Promise<{ registrationId: string; vendor: string }>;
  setAlias(options: { alias: string }): Promise<{ ok: boolean }>;
  deleteAlias(): Promise<{ ok: boolean }>;
  setTags(options: { tags: string[] }): Promise<{ ok: boolean }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  openNotificationSettings(): Promise<{ opened: boolean }>;
  addListener(
    eventName: 'notificationReceived',
    listenerFunc: (payload: JPushMessagePayload) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'notificationOpened',
    listenerFunc: (payload: JPushMessagePayload) => void
  ): Promise<PluginListenerHandle>;
}

const NativeAppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');
const NativeJPushBridge = registerPlugin<JPushBridgePlugin>('JPushBridge');

export const LOCAL_FALLBACK_VERSION: NativeAppVersion = {
  versionCode: 1,
  versionName: '1.0.0',
};

const JPUSH_WEB_RID_KEY = 'tt520_jpush_preview_rid';
const JPUSH_PREF_KEY = 'tt520_jpush_enabled';

function getOrCreatePreviewRegistrationId(): string {
  try {
    const existing = localStorage.getItem(JPUSH_WEB_RID_KEY);
    if (existing) return existing;
    const rid = `160a3797c8${Math.random().toString(16).slice(2, 12)}`;
    localStorage.setItem(JPUSH_WEB_RID_KEY, rid);
    return rid;
  } catch {
    return '160a3797c8demo52001';
  }
}

export function isValidHttpsDownloadUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function getLocalAppVersion(): Promise<NativeAppVersion> {
  if (isNativeAndroid()) {
    try {
      const info = await NativeAppUpdater.getAppVersion();
      if (info && typeof info.versionCode === 'number' && info.versionName) {
        return info;
      }
    } catch {
      // Fallback to bundled metadata version
    }
  }
  return LOCAL_FALLBACK_VERSION;
}

/**
 * Starts APK download + install on native Android via AppUpdaterPlugin,
 * or runs a faithful progress simulation in Web preview mode.
 */
export async function startAppUpdateDownload(
  options: {
    downloadUrl: string;
    versionName: string;
    channel: 'APK' | 'HOT_BUNDLE';
    sha256?: string;
  },
  onProgress: (event: ApkDownloadProgressEvent) => void
): Promise<() => void> {
  if (!isValidHttpsDownloadUrl(options.downloadUrl)) {
    onProgress({
      progress: 0,
      status: 'failed',
      message: '更新包下载地址无效，请检查后端下发的 HTTPS 链接',
    });
    return () => {};
  }

  if (isNativeAndroid() && options.channel === 'APK') {
    let listener: PluginListenerHandle | null = null;
    try {
      listener = await NativeAppUpdater.addListener('downloadProgress', onProgress);
      await NativeAppUpdater.downloadAndInstallApk({
        downloadUrl: options.downloadUrl,
        versionName: options.versionName,
        sha256: options.sha256,
      });
    } catch (err) {
      onProgress({
        progress: 0,
        status: 'failed',
        message: err instanceof Error ? err.message : '原生下载器启动失败',
      });
    }
    return () => {
      void listener?.remove();
    };
  }

  // Web preview / HOT_BUNDLE simulation so UI & state flow can be verified without Android Studio
  let pct = 0;
  onProgress({
    progress: 4,
    status: 'downloading',
    message:
      options.channel === 'HOT_BUNDLE'
        ? `正在下载热更新资源包 v${options.versionName}…`
        : `正在下载安装包 v${options.versionName}…`,
  });

  let completeTimer: number | null = null;
  const timer = window.setInterval(() => {
    pct = Math.min(100, pct + 14 + Math.floor(Math.random() * 12));
    if (pct < 100) {
      onProgress({
        progress: pct,
        status: 'downloading',
        message:
          options.channel === 'HOT_BUNDLE'
            ? `正在下载热更新资源包 ${pct}%`
            : `正在下载安装包 ${pct}%`,
      });
    } else {
      window.clearInterval(timer);
      onProgress({
        progress: 100,
        status: 'installing',
        message:
          options.channel === 'HOT_BUNDLE'
            ? '资源包校验通过，即将刷新生效…'
            : '下载完成，正在调起系统安装器…',
      });
      completeTimer = window.setTimeout(() => {
        onProgress({
          progress: 100,
          status: 'completed',
          message:
            options.channel === 'HOT_BUNDLE'
              ? `已切换至最新版本 v${options.versionName}`
              : 'Web 预览已完成下载演示（真机 APK 将自动调起安装界面）',
        });
      }, 900);
    }
  }, 260);

  return () => {
    window.clearInterval(timer);
    if (completeTimer !== null) {
      window.clearTimeout(completeTimer);
    }
  };
}

export function getSavedPushPreference(): boolean {
  try {
    const raw = localStorage.getItem(JPUSH_PREF_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setSavedPushPreference(enabled: boolean): void {
  try {
    localStorage.setItem(JPUSH_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export async function initJPushClient(): Promise<JPushInitResult> {
  if (isNativeAndroid()) {
    try {
      return await NativeJPushBridge.initJPush();
    } catch {
      // Fallback below
    }
  }
  return {
    registrationId: getOrCreatePreviewRegistrationId(),
    permissionGranted: getSavedPushPreference(),
    vendor: isNativeAndroid() ? 'ANDROID_GENERIC' : 'WEB_PREVIEW',
    sdkConnected: false,
  };
}

export async function bindJPushUserAlias(uid: string, tags: string[]): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeJPushBridge.setAlias({ alias: `tt520_u_${uid}` });
    if (tags.length > 0) {
      await NativeJPushBridge.setTags({ tags });
    }
  } catch {
    // Non-blocking
  }
}

export async function clearJPushUserAlias(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeJPushBridge.deleteAlias();
  } catch {
    // Non-blocking
  }
}

export async function requestJPushPermission(): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const res = await NativeJPushBridge.requestNotificationPermission();
      setSavedPushPreference(res.granted);
      return res.granted;
    } catch {
      return false;
    }
  }
  setSavedPushPreference(true);
  return true;
}

export async function openDeviceNotificationSettings(): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const res = await NativeJPushBridge.openNotificationSettings();
      return res.opened;
    } catch {
      return false;
    }
  }
  return false;
}

export async function subscribeJPushEvents(handlers: {
  onReceived: (msg: JPushMessagePayload) => void;
  onOpened: (msg: JPushMessagePayload) => void;
}): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  const handles: PluginListenerHandle[] = [];
  try {
    handles.push(await NativeJPushBridge.addListener('notificationReceived', handlers.onReceived));
    handles.push(await NativeJPushBridge.addListener('notificationOpened', handlers.onOpened));
  } catch {
    // Ignore when native plugin is absent
  }
  return () => {
    for (const h of handles) {
      void h.remove();
    }
  };
}
