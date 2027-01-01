import { type PluginListenerHandle } from '@capacitor/core';
import CsjAd from '../plugins/CsjAdPlugin';
import { isNativeAndroid } from './nativeBridge';

/** 穿山甲应用 ID（与 Android MainApplication 中保持一致） */
export const AD_APP_ID = '5947876';
/** 激励视频广告位，按优先级从高到低排列（105046430 保价 1500） */
export const AD_REWARD_SLOT_IDS = ['105046430'];
/** 默认激励视频广告位（Web 模拟广告与后端校验共用同一广告位 ID） */
export const REWARD_VIDEO_SLOT_ID = AD_REWARD_SLOT_IDS[0];
/** 抖音闭环电商「逛商城赢金币」广告位：D 竞价有奖励 */
export const MALL_REWARD_SLOT_ID = '105078489';

let csjDebugLogHandle: PluginListenerHandle | null = null;
let isProcessing = false;
let lastEcpm = 0;
let preloadedSlotId: string | null = null;
let isAdReady = false;
let preloadListenerHandles: PluginListenerHandle[] = [];

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const isNativeAdAvailable = (): boolean => {
  return (
    isNativeAndroid() &&
    typeof CsjAd !== 'undefined' &&
    !!CsjAd &&
    typeof CsjAd.loadRewardVideoAd === 'function'
  );
};

export const getAdUserId = (): string => {
  return localStorage.getItem('tt520_uid') || localStorage.getItem('userId') || '';
};

export const getAdDeviceId = (): string => {
  // 与参考项目 utils/device.ts 完全一致：csj_ 前缀用于后端识别穿山甲平台
  let deviceId = localStorage.getItem('csj_deviceId');
  if (!deviceId) {
    deviceId = 'csj_device_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('csj_deviceId', deviceId);
  }
  return deviceId;
};

const getExtraData = (slotId: string): string => {
  return JSON.stringify({
    employeeId: localStorage.getItem('employeeId') || '',
    deviceId: getAdDeviceId(),
    slotId,
    appId: AD_APP_ID,
  });
};

export const initializeAdSdk = async (): Promise<void> => {
  if (typeof window === 'undefined') return;

  try {
    if (isNativeAdAvailable()) {
      console.log('原生 Android 环境，使用穿山甲原生 SDK');

      try {
        const sdkReady = await CsjAd.isSdkReady();
        if (sdkReady.ready) {
          console.log('📱 穿山甲SDK已就绪');
        } else {
          console.log('📱 穿山甲SDK尚未就绪，等待初始化完成');
        }
      } catch (error) {
        console.warn('检查SDK就绪状态失败:', error);
      }

      const csjDebugLogListener = (data: { tag?: string; message?: string } | undefined) => {
        if (!data) return;
        const tag = data.tag || 'UNKNOWN';
        const message = data.message || '';

        const colors: { [key: string]: string } = {
          LOAD: 'color: #3B82F6',
          SUCCESS: 'color: #10B981',
          ERROR: 'color: #EF4444',
          ECPM: 'color: #8B5CF6',
          ECPM_ERROR: 'color: #F59E0B',
          AD: 'color: #06B6D4',
          REWARD: 'color: #10B981',
          SHOW: 'color: #14B8A6',
          DOWNLOAD: 'color: #F97316',
          STATUS: 'color: #6B7280',
          AUTH: 'color: #84CC16',
          COUPON: 'color: #A855F7',
        };

        const isErrorLog =
          tag === 'ERROR' ||
          /(?:isRewardValid=false|verify=false|失败|无效|异常|错误|errorCode=(?!20000\b|0\b)\d+)/i.test(
            message
          );
        const color = isErrorLog ? 'color: #EF4444' : colors[tag] || 'color: #6B7280';
        console.log(`%c[CSJ][${tag}] ${message}`, color);

        if (tag === 'ECPM') {
          const ecpmMatch = message.match(/ECPM=([\d.]+)/);
          if (ecpmMatch && ecpmMatch[1]) {
            lastEcpm = parseFloat(ecpmMatch[1]);
            console.log(`🔄 全局ECPM已更新: ${lastEcpm}`);
          }
        }
      };

      try {
        csjDebugLogHandle = await CsjAd.addListener('onCsjDebugLog', csjDebugLogListener);
        console.log('🔍 CsjAd调试日志监听器已注册');
      } catch (e) {
        console.warn('注册CsjAd调试日志监听器失败:', e);
      }
    }
  } catch (error) {
    console.error('初始化广告 SDK 失败:', error);
  }
};

export const cleanupDebugLogListener = (): void => {
  if (csjDebugLogHandle) {
    try {
      void csjDebugLogHandle.remove();
      console.log('🔍 CsjAd调试日志监听器已清理');
      csjDebugLogHandle = null;
    } catch (e) {
      console.warn('清理调试日志监听器失败:', e);
    }
  }
};

const cleanupPreloadListeners = (): void => {
  for (const handle of preloadListenerHandles) {
    try {
      void handle.remove();
    } catch (e) {
      console.warn('清理预缓存监听器失败:', e);
    }
  }
  preloadListenerHandles.length = 0;
};

export const preloadRewardVideoAd = async (): Promise<void> => {
  if (!isNativeAdAvailable()) {
    console.log('非原生环境，跳过预缓存');
    return;
  }

  console.log('🚀 开始冷启动预缓存广告...');

  cleanupPreloadListeners();

  const slotId = AD_REWARD_SLOT_IDS[0];
  const userId = getAdUserId();
  const extraData = getExtraData(slotId);

  const onAdLoaded = () => {
    console.log(`✅ 预缓存 - 广告位 ${slotId} 加载成功`);
    preloadedSlotId = slotId;
    isAdReady = true;
  };

  const onVideoDownloadSuccess = () => {
    console.log(`✅ 预缓存 - 广告位 ${slotId} 缓存成功`);
    preloadedSlotId = slotId;
    isAdReady = true;
  };

  const onAdFailed = (error: { code?: string | number; error?: string; message?: string }) => {
    const code = error?.code || 'unknown';
    const msg = error?.error || error?.message || '未知错误';
    console.log(`❌ 预缓存 - 广告位 ${slotId} 加载失败 [code=${code}]: ${msg}`);
    console.log('   完整错误详情:', error);
    preloadedSlotId = null;
    isAdReady = false;
  };

  CsjAd.addListener('onAdLoaded', onAdLoaded)
    .then((handle) => preloadListenerHandles.push(handle))
    .catch(console.warn);
  CsjAd.addListener('onVideoDownloadSuccess', onVideoDownloadSuccess)
    .then((handle) => preloadListenerHandles.push(handle))
    .catch(console.warn);
  CsjAd.addListener('onAdFailed', onAdFailed)
    .then((handle) => preloadListenerHandles.push(handle))
    .catch(console.warn);

  try {
    await CsjAd.loadRewardVideoAd({
      adId: slotId,
      userId,
      extraData,
    });
    console.log('✅ 预缓存 - 加载命令已发送');
  } catch (error) {
    console.error('❌ 预缓存 - 加载命令发送失败:', error);
    cleanupPreloadListeners();
  }
};

const trySingleAdSlot = async (slotId: string): Promise<{ ecpm: number; slotId: string } | null> => {
  return new Promise((resolve, reject) => {
    let isResolved = false;
    let sawInvalidReward = false;
    let extremeTimeoutId: ReturnType<typeof setTimeout> | null = null;
    const listenerHandles: PluginListenerHandle[] = [];

    const cleanupListeners = () => {
      for (const handle of listenerHandles) {
        try {
          void handle.remove();
        } catch (e) {
          console.warn(`清理监听器失败 (${slotId}):`, e);
        }
      }
      listenerHandles.length = 0;
    };

    const resolveOnce = (result: { ecpm: number; slotId: string } | null) => {
      if (!isResolved) {
        isResolved = true;
        if (extremeTimeoutId) clearTimeout(extremeTimeoutId);
        cleanupListeners();
        resolve(result);
      }
    };

    const rejectWithError = (error: Error) => {
      if (!isResolved) {
        isResolved = true;
        if (extremeTimeoutId) clearTimeout(extremeTimeoutId);
        cleanupListeners();
        reject(error);
      }
    };

    extremeTimeoutId = setTimeout(() => {
      if (!isResolved) {
        console.log(`⏱️ 广告极端超时（5分钟），强制清理监听器 (${slotId})`);
        resolveOnce(null);
      }
    }, 5 * 60 * 1000);

    const onRewardVerify = (result: { ecpm?: number; rewardVerify?: boolean }) => {
      if (isResolved) return;
      if (result?.rewardVerify !== true) {
        sawInvalidReward = true;
        console.log(`⚠️ 广告位 ${slotId} 奖励回调无效(rewardVerify=${String(result?.rewardVerify)})，等待有效回调...`);
        return;
      }
      const ecpm = result?.ecpm || lastEcpm || 0;
      resolveOnce({ ecpm, slotId });
    };

    const onAdFailed = (error: { code?: string | number; error?: string; message?: string }) => {
      if (isResolved) return;
      const code = error?.code || 'unknown';
      const msg = error?.error || error?.message || '未知错误';
      console.log(`❌ 广告位 ${slotId} 加载失败 [code=${code}]: ${msg}`);
      console.log('   完整错误详情:', error);
      resolveOnce(null);
    };

    const onAdClose = () => {
      if (isResolved) return;
      console.log('⏳ 广告关闭，等待奖励回调...');
      setTimeout(() => {
        if (!isResolved) {
          console.log(`❌ 广告关闭后5秒未收到有效奖励回调，sawInvalidReward=${sawInvalidReward}`);
          rejectWithError(new Error(sawInvalidReward ? '未获得有效奖励' : '用户中途返回'));
        }
      }, 5000);
    };

    const onAdLoaded = () => {
      if (isResolved) return;
      console.log(`✅ 广告位 ${slotId} 加载成功`);
    };

    const onVideoDownloadSuccess = () => {
      if (isResolved) return;
      console.log(`✅ 广告位 ${slotId} 缓存成功，准备显示`);
      try {
        void CsjAd.showRewardVideoAd();
      } catch (e) {
        console.error('❌ 显示广告失败:', e);
        resolveOnce(null);
      }
    };

    const onAdShow = () => {
      console.log('📺 广告开始展示');
    };

    CsjAd.addListener('onRewardVerify', onRewardVerify)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdFailed', onAdFailed)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdClose', onAdClose)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdLoaded', onAdLoaded)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onVideoDownloadSuccess', onVideoDownloadSuccess)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdShow', onAdShow)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);

    const userId = getAdUserId();
    const extraData = getExtraData(slotId);

    CsjAd.loadRewardVideoAd({
      adId: slotId,
      userId,
      extraData,
    }).catch((error: unknown) => {
      if (!isResolved) {
        isResolved = true;
        console.log(`❌ 广告位 ${slotId} 请求失败:`, error);
        cleanupListeners();
        resolve(null);
      }
    });
  });
};

const showPreloadedAd = async (): Promise<{ ecpm: number; slotId: string } | null> => {
  return new Promise((resolve, reject) => {
    let isResolved = false;
    let extremeTimeoutId: ReturnType<typeof setTimeout> | null = null;
    const listenerHandles: PluginListenerHandle[] = [];

    const cleanupListeners = () => {
      for (const handle of listenerHandles) {
        try {
          void handle.remove();
        } catch (e) {
          console.warn('清理预缓存广告监听器失败:', e);
        }
      }
      listenerHandles.length = 0;
      preloadedSlotId = null;
      isAdReady = false;
      cleanupPreloadListeners();
    };

    const resolveOnce = (result: { ecpm: number; slotId: string } | null) => {
      if (!isResolved) {
        isResolved = true;
        if (extremeTimeoutId) clearTimeout(extremeTimeoutId);
        cleanupListeners();
        resolve(result);
      }
    };

    const rejectWithError = (error: Error) => {
      if (!isResolved) {
        isResolved = true;
        if (extremeTimeoutId) clearTimeout(extremeTimeoutId);
        cleanupListeners();
        reject(error);
      }
    };

    extremeTimeoutId = setTimeout(() => {
      if (!isResolved) {
        console.log('⏱️ 预缓存广告极端超时（5分钟）');
        resolveOnce(null);
      }
    }, 5 * 60 * 1000);

    const onRewardVerify = (result: { ecpm?: number }) => {
      if (isResolved) return;
      const ecpm = result?.ecpm || lastEcpm || 0;
      resolveOnce({ ecpm, slotId: preloadedSlotId || AD_REWARD_SLOT_IDS[0] });
    };

    const onAdClose = () => {
      if (isResolved) return;
      console.log('⏳ 预缓存广告关闭，等待奖励回调...');
      setTimeout(() => {
        if (!isResolved) {
          console.log('❌ 预缓存广告关闭后5秒未收到奖励回调，用户中途返回');
          rejectWithError(new Error('用户中途返回'));
        }
      }, 5000);
    };

    const onAdShow = () => {
      console.log('📺 预缓存广告开始展示');
    };

    CsjAd.addListener('onRewardVerify', onRewardVerify)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdClose', onAdClose)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);
    CsjAd.addListener('onAdShow', onAdShow)
      .then((handle) => listenerHandles.push(handle))
      .catch(console.warn);

    try {
      void CsjAd.showRewardVideoAd();
      console.log('✅ 开始展示预缓存广告');
    } catch (error) {
      console.error('❌ 显示预缓存广告失败:', error);
      resolveOnce(null);
    }
  });
};

export const showRewardVideo = async (): Promise<{ ecpm: number; slotId: string }> => {
  return new Promise((resolve, reject) => {
    void (async () => {
      if (isProcessing) {
        console.log('⚠️ 已有广告正在处理，请等待');
        reject(new Error('已有广告正在处理'));
        return;
      }

      isProcessing = true;

      console.log('========== 开始加载激励视频广告 ==========');
      console.log('所有广告位:', AD_REWARD_SLOT_IDS);
      console.log('是否原生环境:', isNativeAdAvailable());
      console.log('是否有预缓存广告:', !!preloadedSlotId);

      if (preloadedSlotId && isAdReady) {
        console.log(`🎯 使用预缓存广告: ${preloadedSlotId}`);
        try {
          const result = await showPreloadedAd();
          if (result) {
            console.log(`✅ 预缓存广告成功，eCPM: ${result.ecpm}`);
            isProcessing = false;
            resolve(result);
            return;
          }
        } catch (error) {
          console.log('❌ 预缓存广告失败:', error);
        }
      }

      for (let i = 0; i < AD_REWARD_SLOT_IDS.length; i++) {
        const slotId = AD_REWARD_SLOT_IDS[i];
        console.log(`🔄 尝试广告位 [${i + 1}/${AD_REWARD_SLOT_IDS.length}]: ${slotId}`);

        try {
          const result = await trySingleAdSlot(slotId);
          if (result) {
            console.log(`✅ 广告位 ${slotId} 成功，eCPM: ${result.ecpm}`);
            isProcessing = false;
            resolve(result);
            return;
          }
        } catch (error) {
          console.log(`❌ 广告位 ${slotId} 失败（用户中途返回或其他原因）:`, error);
          isProcessing = false;
          reject(error instanceof Error ? error : new Error('广告加载失败'));
          return;
        }

        if (i < AD_REWARD_SLOT_IDS.length - 1) {
          console.log('⏱️ 等待 500ms 后尝试下一个广告位...');
          await delay(500);
        }
      }

      console.log('❌ 所有广告位都失败');
      isProcessing = false;
      reject(new Error('暂无广告'));
    })();
  });
};
