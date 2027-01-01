import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_APK_DOWNLOAD_URL,
  DEFAULT_OFFICIAL_INVITER_UID,
  formatBpsPercent,
  resolveProgressFull,
  type AbMode,
  type ApiTrafficLog,
  type AppUpdateInfo,
  type AssistedPartner,
  type BridgePendingBonus,
  type CpsOrderItem,
  type CpsOrderScope,
  type CpsOrderStatus,
  type HomeStateResponse,
  type JPushMessagePayload,
  type MatrixAppItem,
  type WithdrawChannel,
} from './types/prd';
import { INITIAL_CPS_ORDERS } from './data/cpsOrders';
import {
  clearAuthToken,
  copyTextWithFallback,
  generateUuid,
  playCoinFeedback,
  prdApi,
} from './utils/api';
import CsjAd from './plugins/CsjAdPlugin';
import TTSPlugin from './plugins/TTSPlugin';
import {
  cleanupDebugLogListener,
  getAdDeviceId,
  getAdUserId,
  initializeAdSdk,
  isNativeAdAvailable,
  MALL_REWARD_SLOT_ID,
  REWARD_VIDEO_SLOT_ID,
  showRewardVideo,
} from './utils/csjAdManager';
import {
  bindJPushUserAlias,
  clearJPushUserAlias,
  getLocalAppVersion,
  getSavedPushPreference,
  initJPushClient,
  isNativeAndroid,
  LOCAL_FALLBACK_VERSION,
  openDeviceNotificationSettings,
  requestJPushPermission,
  setSavedPushPreference,
  subscribeJPushEvents,
  type NativeAppVersion,
} from './utils/nativeBridge';
import { APP_ICON_520, MY_WECHAT_PROFILE, clearWeChatProfile } from './utils/assets';
import { ProgressHub } from './components/ProgressHub';
import { AssistCenter } from './components/AssistCenter';
import {
  FloatingFriendsButton,
  FriendsLeaderboardSheet,
} from './components/FriendsLeaderboardSheet';
import { MatrixAppsList } from './components/MatrixAppsList';
import {
  AdVideoModal,
  BridgeEnergyModal,
  ClipboardInviteModal,
  PosterModal,
  RecordsSheet,
  RulesSheet,
  WithdrawModal,
  WithdrawSuccessModal,
} from './components/AppModals';
import { BottomNav, type MainTab } from './components/BottomNav';
import { InviteBindGate } from './components/InviteBindGate';
import { MyProfilePage } from './components/MyProfilePage';
import type { LedgerTab } from './components/WithdrawLedgerPage';
import { CpsMallPage } from './components/CpsMallPage';

const TeamPage = lazy(() =>
  import('./components/TeamPage').then((m) => ({ default: m.TeamPage }))
);
const WithdrawLedgerPage = lazy(() =>
  import('./components/WithdrawLedgerPage').then((m) => ({ default: m.WithdrawLedgerPage }))
);
const InvitePosterPage = lazy(() =>
  import('./components/InvitePosterPage').then((m) => ({ default: m.InvitePosterPage }))
);
const CpsOrdersPage = lazy(() =>
  import('./components/CpsOrdersPage').then((m) => ({ default: m.CpsOrdersPage }))
);
const CpsReportPage = lazy(() =>
  import('./components/CpsReportPage').then((m) => ({ default: m.CpsReportPage }))
);
const MallBrowseModal = lazy(() =>
  import('./components/MallBrowseModal').then((m) => ({ default: m.MallBrowseModal }))
);
const MatrixBridgeOverlay = lazy(() =>
  import('./components/MatrixBridgeOverlay').then((m) => ({ default: m.MatrixBridgeOverlay }))
);
const QaInspectorPanel = lazy(() =>
  import('./components/QaInspectorPanel').then((m) => ({ default: m.QaInspectorPanel }))
);
import {
  GuestWeChatLoginModal,
  LoginPage,
  type AuthMode,
} from './components/LoginPage';
import {
  AppUpdateModal,
  PushBannerToast,
  PushSettingsSheet,
} from './components/AppUpdateAndPushUI';

type ToastTone = 'info' | 'success' | 'error';
type SubPage = null | 'team' | 'ledger' | 'poster' | 'cps_orders' | 'cps_report';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => {
    try {
      // 已登录（本地存在有效 token）则直接进入首页，无需重复微信授权
      return localStorage.getItem('tt520_auth_token') ? 'wechat' : null;
    } catch {
      return null;
    }
  });
  const [showGuestLoginPrompt, setShowGuestLoginPrompt] = useState(false);
  const [apkDownloadUrl, setApkDownloadUrl] = useState(DEFAULT_APK_DOWNLOAD_URL);
  const [officialInviterUid, setOfficialInviterUid] = useState(DEFAULT_OFFICIAL_INVITER_UID);
  const [needsInviteBind, setNeedsInviteBind] = useState(false);
  const [inviteBindDismissed, setInviteBindDismissed] = useState(false);
  const [showInviteBindPrompt, setShowInviteBindPrompt] = useState(false);
  const [goldCoins, setGoldCoins] = useState<number>(28500);
  const [cpsOrders, setCpsOrders] = useState<CpsOrderItem[]>(() => INITIAL_CPS_ORDERS);
  const pendingCpsCoins = useMemo(
    () =>
      cpsOrders.reduce(
        (sum, ord) => (ord.status === 'PENDING_SETTLE' ? sum + ord.rewardCoins : sum),
        0
      ),
    [cpsOrders]
  );
  const [initError, setInitError] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('redpacket');
  const [subPage, setSubPage] = useState<SubPage>(null);
  const [isMallSearchOpen, setIsMallSearchOpen] = useState(false);
  const [ledgerInitialTab, setLedgerInitialTab] = useState<LedgerTab>('withdraw');
  const [cpsOrderInitScope, setCpsOrderInitScope] = useState<CpsOrderScope>('self');
  const [cpsOrderInitStatus, setCpsOrderInitStatus] = useState<CpsOrderStatus | 'all'>('all');
  const appScrollRef = useRef<HTMLDivElement | null>(null);
  const [clipboardRegex, setClipboardRegex] = useState('\\b[1-9]\\d{5}\\b');
  const [home, setHome] = useState<HomeStateResponse | null>(null);
  const homeRef = useRef<HomeStateResponse | null>(null);
  homeRef.current = home;
  const storedUid = (() => {
    try {
      return localStorage.getItem('tt520_uid') || '';
    } catch {
      return '';
    }
  })();
  const currentUid = storedUid || home?.myAssist?.shareCode || MY_WECHAT_PROFILE.uid || '';
  const [apiLogs, setApiLogs] = useState<ApiTrafficLog[]>([]);

  // Single Source of Truth clock calibration: timeOffset = serverNow - performance.now()
  const timeOffsetRef = useRef<number>(Date.now() - performance.now());
  const [timeOffsetDisplay, setTimeOffsetDisplay] = useState<number>(0);
  const [calibratedNow, setCalibratedNow] = useState<number>(Date.now());
  const [deviceTamperDays, setDeviceTamperDays] = useState(0);

  // UI & Audio feedback
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: ToastTone } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [coinBurstKey, setCoinBurstKey] = useState(0);
  const [coinBurstLabel, setCoinBurstLabel] = useState('+4.50%');
  const [reminderSet, setReminderSet] = useState(false);

  // Modals & sheets
  const [showRules, setShowRules] = useState(false);
  const [showRecords, setShowRecords] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawRequestId, setWithdrawRequestId] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [successOrderNo, setSuccessOrderNo] = useState<string | null>(null);
  const [showPoster, setShowPoster] = useState(false);
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [activeBridgeApp, setActiveBridgeApp] = useState<MatrixAppItem | null>(null);
  const [energyBonus, setEnergyBonus] = useState<BridgePendingBonus | null>(null);
  const [showMobileQa, setShowMobileQa] = useState(false);
  const [showMallBrowse, setShowMallBrowse] = useState(false);
  const [showFriendsDrawer, setShowFriendsDrawer] = useState(false);

  // Video ad simulation / native CSJ ad states
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adSeconds, setAdSeconds] = useState(4);
  const [pendingAssistTarget, setPendingAssistTarget] = useState<{
    targetUid?: string;
    targetShareCode?: string;
    nickname: string;
  } | null>(null);
  const [adRoundSnapshot, setAdRoundSnapshot] = useState(1);
  const [isAdMatching, setIsAdMatching] = useState(false);
  const [isMallLoading, setIsMallLoading] = useState(false);
  const [busyPartnerUid, setBusyPartnerUid] = useState<string | null>(null);

  // B-Mode App Auto-Update & JPush Notification state
  const [appVersion, setAppVersion] = useState<NativeAppVersion>(LOCAL_FALLBACK_VERSION);
  const [pendingUpdate, setPendingUpdate] = useState<AppUpdateInfo | null>(null);
  const [showPushSettings, setShowPushSettings] = useState(false);
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => getSavedPushPreference());
  const [jpushInfo, setJpushInfo] = useState({
    registrationId: '',
    vendor: 'WEB_PREVIEW',
    sdkConnected: false,
  });
  const [activePushBanner, setActivePushBanner] = useState<JPushMessagePayload | null>(null);
  const pushBannerTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, tone: ToastTone = 'info') => {
    setToast({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const syncServerClock = useCallback((serverNow: number) => {
    const offset = serverNow - performance.now();
    timeOffsetRef.current = offset;
    setTimeOffsetDisplay(offset);
    setCalibratedNow(serverNow);
  }, []);

  const refreshLogs = useCallback(async () => {
    try {
      const { data } = await prdApi.getLogs();
      // 生产/联调后端未实现 /dev/logs（返回 404 JSON）时保持现有日志列表，避免 setApiLogs(undefined) 崩溃
      if (data && Array.isArray(data.logs)) {
        setApiLogs(data.logs);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchHomeState = useCallback(
    async (consumeBridge = false) => {
      const { data } = await prdApi.getHomeState(consumeBridge);
      if (
        !data ||
        typeof data.serverNow !== 'number' ||
        typeof data.taskStatus !== 'string' ||
        !data.myAssist ||
        !Array.isArray(data.assistedPartners)
      ) {
        throw new Error('INVALID_HOME_STATE');
      }
      syncServerClock(data.serverNow);
      setHome(data);
      if (typeof data.needsInviteBind === 'boolean') {
        setNeedsInviteBind(data.needsInviteBind);
        if (!data.needsInviteBind) {
          setInviteBindDismissed(false);
          setShowInviteBindPrompt(false);
        }
      }
      if (data.bridgePending && consumeBridge) {
        setEnergyBonus(data.bridgePending);
        playCoinFeedback(muted, 'success');
        setCoinBurstLabel(`+${formatBpsPercent(data.bridgePending.addedProgress, data.progressFull)}`);
        setCoinBurstKey((k) => k + 1);
      }
      void refreshLogs();
      return data;
    },
    [muted, refreshLogs, syncServerClock]
  );

  const checkForBModeUpdate = useCallback(
    async (
      abMode: AbMode,
      inlineUpdate?: AppUpdateInfo,
      manual = false
    ): Promise<void> => {
      const localVer = await getLocalAppVersion();
      setAppVersion(localVer);

      // Only trigger automatic update checks on B-mode operational build (unless user tapped manually)
      if (!manual && abMode !== 'B') return;

      const candidate =
        inlineUpdate ??
        (await prdApi.checkAppVersion({
          platform: isNativeAndroid() ? 'android' : 'web',
          versionCode: localVer.versionCode,
          versionName: localVer.versionName,
          abMode,
        }));

      if (!candidate || !candidate.hasUpdate) {
        if (manual) {
          showToast(`当前已是最新版本 v${localVer.versionName}`, 'success');
        }
        return;
      }

      const allowedModes = candidate.effectiveAbModes ?? ['B'];
      if (!manual && !allowedModes.includes(abMode)) return;

      const isNewer = candidate.latestVersionCode > localVer.versionCode;
      if (!isNewer) {
        if (manual) {
          showToast(`当前已是最新版本 v${localVer.versionName}`, 'success');
        }
        return;
      }

      const mustForce =
        candidate.forceUpdate ||
        (typeof candidate.minSupportedVersionCode === 'number' &&
          localVer.versionCode < candidate.minSupportedVersionCode);

      if (!manual && !mustForce) {
        try {
          const dismissed = sessionStorage.getItem('tt520_dismissed_update_code');
          if (dismissed === String(candidate.latestVersionCode)) return;
        } catch {
          // Ignore storage errors
        }
      }

      setPendingUpdate({ ...candidate, forceUpdate: mustForce });
    },
    [showToast]
  );

  const bootstrapApp = useCallback(async (isActive: () => boolean = () => true) => {
    setBooting(true);
    setInitError(false);
    const minSplash = new Promise((r) => window.setTimeout(r, 1000));
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const [{ data: cfg }] = await Promise.all([
          prdApi.getConfig(),
          attempt === 1 ? minSplash : Promise.resolve(),
        ]);
        if (!isActive()) return;
        if (!cfg || typeof cfg.serverNow !== 'number' || typeof cfg.clipboardRegex !== 'string') {
          throw new Error('INVALID_APP_CONFIG');
        }
        syncServerClock(cfg.serverNow);
        setClipboardRegex(cfg.clipboardRegex);
        setApkDownloadUrl(cfg.downloadUrl || DEFAULT_APK_DOWNLOAD_URL);
        setOfficialInviterUid(cfg.officialInviterUid || DEFAULT_OFFICIAL_INVITER_UID);
        await fetchHomeState(false);
        void checkForBModeUpdate(cfg.abMode, cfg.update, false);
        if (isActive()) {
          setInitError(false);
          setBooting(false);
        }
        return;
      } catch {
        if (!isActive()) return;
        if (attempt < maxAttempts) {
          await new Promise((r) => window.setTimeout(r, attempt * 500));
        } else {
          setInitError(true);
          setBooting(false);
          showToast('初始化配置失败，请点击重试', 'error');
        }
      }
    }
  }, [checkForBModeUpdate, fetchHomeState, showToast, syncServerClock]);

  // Fast Splash boot directly into 《天天520》 with automatic transient-error retry
  useEffect(() => {
    let active = true;
    void bootstrapApp(() => active);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Foreground resume listener (onResume): silently refresh home state & consume pending matrix reward
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchHomeState(true).catch(() => {
        // Ignore transient network errors on resume
      });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [fetchHomeState]);

  // Keep home/task status fresh while app is visible (invitee may complete tasks on another device)
  const hasHome = Boolean(home);
  useEffect(() => {
    if (!authMode || !hasHome) return;
    const refreshIfVisible = (consumeBridge = false) => {
      if (document.visibilityState !== 'visible') return;
      void fetchHomeState(consumeBridge).catch(() => {
        // Ignore transient refresh errors
      });
    };
    const onFocus = () => refreshIfVisible(true);
    const onPageShow = () => refreshIfVisible(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);
    const timer = window.setInterval(() => refreshIfVisible(false), 10000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [authMode, fetchHomeState, hasHome]);

  // 初始化穿山甲广告 SDK（与参考项目 Home.vue 一致：只初始化，不启用预缓存；Web 预览继续走模拟弹窗）
  useEffect(() => {
    if (!isNativeAdAvailable()) return;
    let active = true;
    void (async () => {
      await initializeAdSdk();
      // 参考项目原逻辑：预缓存调用被注释，保持与已跑通版本完全一致
      // preloadRewardVideoAd().catch(console.error);
      if (!active) return;
    })();
    return () => {
      active = false;
      cleanupDebugLogListener();
    };
  }, []);

  // 1-second server-calibrated tick ONLY when LOCKED_TODAY countdown is active (prevents idle 1Hz full-tree re-renders)
  useEffect(() => {
    if (home?.taskStatus !== 'LOCKED_TODAY') return;
    const id = window.setInterval(() => {
      const now = performance.now() + timeOffsetRef.current;
      setCalibratedNow(now);

      if (home.lockExpireAt > 0 && now >= home.lockExpireAt) {
        void fetchHomeState(false);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [fetchHomeState, home?.lockExpireAt, home?.taskStatus]);

  // Clean up ephemeral toast & push banner timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (pushBannerTimerRef.current) window.clearTimeout(pushBannerTimerRef.current);
    };
  }, []);

  // Ad video countdown ticker
  useEffect(() => {
    if (!adModalOpen) return;
    if (adSeconds <= 0) {
      void completeAdVideo(false);
      return;
    }
    const id = window.setTimeout(() => setAdSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adModalOpen, adSeconds]);

  const handleOpenPushMessage = useCallback(
    (msg: JPushMessagePayload) => {
      setActivePushBanner(null);
      if (pushBannerTimerRef.current) {
        window.clearTimeout(pushBannerTimerRef.current);
      }
      void prdApi.ackJPushMessage({ msgId: msg.msgId, action: 'clicked' });

      const extras = msg.extras;
      if (!extras) return;
      if (extras.targetSubPage === 'ledger') {
        setLedgerInitialTab(extras.ledgerTab ?? 'withdraw');
        setSubPage('ledger');
        return;
      }
      if (extras.targetSubPage === 'cps_orders') {
        setCpsOrderInitScope(extras.cpsOrderScope ?? 'self');
        setCpsOrderInitStatus(extras.cpsOrderStatus ?? 'all');
        setSubPage('cps_orders');
        return;
      }
      if (
        extras.targetSubPage === 'team' ||
        extras.targetSubPage === 'poster' ||
        extras.targetSubPage === 'cps_report'
      ) {
        setSubPage(extras.targetSubPage);
        return;
      }
      if (extras.targetTab) {
        setSubPage(null);
        setActiveTab(extras.targetTab);
      }
      if (extras.action === 'open_assist') {
        setSubPage(null);
        setActiveTab('redpacket');
        window.setTimeout(() => {
          document
            .getElementById('assist-center')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 90);
      } else if (extras.action === 'open_rules') {
        setShowRules(true);
      } else if (extras.action === 'open_update') {
        void checkForBModeUpdate(home?.abMode ?? 'B', undefined, true);
      }
    },
    [checkForBModeUpdate, home?.abMode]
  );

  const showForegroundPushBanner = useCallback(
    (msg: JPushMessagePayload) => {
      void prdApi.ackJPushMessage({ msgId: msg.msgId, action: 'received' });
      playCoinFeedback(muted, 'coin');
      setActivePushBanner(msg);
      if (pushBannerTimerRef.current) window.clearTimeout(pushBannerTimerRef.current);
      pushBannerTimerRef.current = window.setTimeout(() => setActivePushBanner(null), 6500);
    },
    [muted]
  );

  const openPushRef = useRef(handleOpenPushMessage);
  const showBannerRef = useRef(showForegroundPushBanner);
  openPushRef.current = handleOpenPushMessage;
  showBannerRef.current = showForegroundPushBanner;

  // Initialize JPush client & bind native listeners cleanly once per authMode
  useEffect(() => {
    let active = true;
    let cleanupListeners: (() => void) | null = null;

    const bootPush = async () => {
      const localVer = await getLocalAppVersion();
      if (!active) return;
      setAppVersion(localVer);

      const res = await initJPushClient();
      if (!active) return;
      setJpushInfo({
        registrationId: res.registrationId,
        vendor: res.vendor,
        sdkConnected: res.sdkConnected,
      });
      setPushEnabled(res.permissionGranted);

      cleanupListeners = await subscribeJPushEvents({
        onReceived: (msg) => showBannerRef.current(msg),
        onOpened: (msg) => openPushRef.current(msg),
      });

      const pushUid = (() => {
        try {
          return localStorage.getItem('tt520_uid') || '';
        } catch {
          return '';
        }
      })() || MY_WECHAT_PROFILE.uid;
      if (authMode === 'wechat' && res.registrationId && pushUid) {
        const alias = `tt520_u_${pushUid}`;
        const tags = ['mode_B', isNativeAndroid() ? 'android' : 'web'];
        await bindJPushUserAlias(pushUid, tags);
        void prdApi.registerJPushDevice({
          registrationId: res.registrationId,
          alias,
          tags,
          platform: isNativeAndroid() ? 'android' : 'web',
          vendor: res.vendor,
          appVersion: localVer.versionName,
          notificationsEnabled: res.permissionGranted,
        });
      }
    };

    void bootPush();
    return () => {
      active = false;
      cleanupListeners?.();
    };
  }, [authMode]);

  const handleSimulateUpdate = (force: boolean) => {
    setPendingUpdate({
      hasUpdate: true,
      channel: 'APK',
      latestVersionCode: appVersion.versionCode + 1,
      latestVersionName: force ? '1.2.0' : '1.1.0',
      forceUpdate: force,
      title: force ? '发现重要新版本' : '发现新版本',
      releaseNotes: force
        ? [
            '升级提现风控与防篡改校验协议，旧版本将于今日停止服务',
            '接入极光推送与厂商离线通道，好友助力与提现到账秒级提醒',
            '优化抖音/淘宝/拼多多/京东四大导购页加载速度与返金币体验',
          ]
        : [
            '新增「消息推送」提醒，好友助力与分红到账实时通知',
            '优化「我的」资产中心卡片与金币提现流畅度',
            '修复部分机型切后台恢复后进度条刷新延迟问题',
          ],
      downloadUrl: 'https://cdn.tt520.app/releases/tiantian520-v1.2.0.apk',
      fileSizeText: '26.8 MB',
      effectiveAbModes: ['B'],
    });
  };

  const handleSimulateJPush = (preset: 'assist' | 'commission' | 'coins') => {
    const now = Date.now();
    if (preset === 'assist') {
      showForegroundPushBanner({
        msgId: `jp_assist_${now}`,
        title: '好友[钱多多]刚为你助力 +3.50%',
        content: '距离今日领取 ¥5.20 元还差一点点，点击立即查看助力进度！',
        receivedAt: now,
        extras: { targetTab: 'redpacket', action: 'open_assist' },
      });
      return;
    }
    if (preset === 'commission') {
      showForegroundPushBanner({
        msgId: `jp_comm_${now}`,
        title: '直推分成 +¥0.52 已到账',
        content: '好友[桃子汽水]刚刚完成提现，你获得 10% 团队分成奖励，点击查看明细。',
        receivedAt: now,
        extras: { targetSubPage: 'ledger', ledgerTab: 'commission' },
      });
      return;
    }
    showForegroundPushBanner({
      msgId: `jp_coins_${now}`,
      title: '购物返金币 +13,350 已到账',
      content: '你的导购返利金币已结算到「我的金币」，点击立即查看购物订单明细。',
      receivedAt: now,
      extras: {
        targetSubPage: 'cps_orders',
        cpsOrderScope: 'self',
        cpsOrderStatus: 'SETTLED',
      },
    });
  };

  const speakProgressIncrease = (addedBps: number, progressFull?: number) => {
    if (muted || !addedBps || addedBps <= 0) return;
    const text = `恭喜你，进度条又增加了${formatBpsPercent(addedBps, progressFull)}`;
    void TTSPlugin.speak({ text }).catch(() => {});
  };

  // Optimistic update + rollback on error（Web 模拟广告与原生穿山甲激励视频共用）
  const submitAdReward = async (options: {
    simulateFail: boolean;
    adSlotId?: string;
    ecpm?: number;
    roundNo?: number;
  }) => {
    const prevSnapshot = homeRef.current;
    if (!prevSnapshot) return;

    const optimisticFull = resolveProgressFull(prevSnapshot.progressFull);
    const optimisticDelta =
      options.ecpm && options.ecpm > 0 ? Math.max(1, Math.round(options.ecpm * 0.5)) : 5;
    const optimisticProgress = Math.min(optimisticFull, prevSnapshot.progress + optimisticDelta);
    const allDoneOptimistic =
      optimisticProgress === optimisticFull &&
      prevSnapshot.dailyTasks.mallBrowse.completed &&
      prevSnapshot.dailyTasks.validInvite.completed;

    setHome({
      ...prevSnapshot,
      progress: optimisticProgress,
      taskStatus: allDoneOptimistic ? 'READY_WITHDRAW' : 'IN_PROGRESS',
    });
    setCoinBurstLabel(`+${formatBpsPercent(optimisticDelta, optimisticFull)}`);
    setCoinBurstKey((k) => k + 1);
    playCoinFeedback(muted, 'coin');

    try {
      const { status, data } = await prdApi.claimAdReward({
        adTransId: `ad_${generateUuid().slice(0, 12)}`,
        adSlotId: options.adSlotId || REWARD_VIDEO_SLOT_ID,
        roundNo: options.roundNo ?? adRoundSnapshot,
        simulateFail: options.simulateFail,
        ecpm: options.ecpm,
        deviceId: isNativeAdAvailable() ? getAdDeviceId() : undefined,
      });
      syncServerClock(data.serverNow);
      if (status >= 400 || !data.accepted) {
        setHome(prevSnapshot);
        playCoinFeedback(muted, 'error');
        showToast(data.rejectMsg || '激励视频入账失败，已回滚进度', 'error');
      } else {
        const rewardFull = resolveProgressFull(data.progressFull ?? prevSnapshot.progressFull);
        await fetchHomeState(false);
        speakProgressIncrease(data.addedProgress, rewardFull);
        if (data.taskStatus === 'READY_WITHDRAW') {
          playCoinFeedback(muted, 'success');
          showToast('3/3 任务已全部解锁！快点击【立即领取 5.20 元】', 'success');
        } else if (data.currentProgress === rewardFull) {
          playCoinFeedback(muted, 'success');
          showToast('任务三已满 100.00%！再完成剩余任务即可领 ¥5.20', 'success');
        } else {
          showToast(`视频奖励到账 +${formatBpsPercent(data.addedProgress, rewardFull)}`, 'success');
        }
      }
      void refreshLogs();
    } catch {
      setHome(prevSnapshot);
      showToast('网络波动，已安全回滚至上次确认进度', 'error');
    }
  };

  const submitAssistHelp = async (
    target: { targetUid?: string; targetShareCode?: string; nickname: string },
    ad: { adTransId: string; adSlotId: string; ecpm?: number; deviceId?: string }
  ) => {
    try {
      const { data } = await prdApi.submitAssist({
        targetUid: target.targetUid,
        targetShareCode: target.targetShareCode,
        adTransId: ad.adTransId,
        adSlotId: ad.adSlotId,
        ecpm: ad.ecpm,
        deviceId: ad.deviceId,
        mode: 'help_back',
      });
      syncServerClock(data.serverNow);
      if (data.accepted) {
        playCoinFeedback(muted, 'coin');
        const full = resolveProgressFull(homeRef.current?.progressFull);
        showToast(
          `已为【${target.nickname}】助力成功 +${formatBpsPercent(data.helperAdded, full)}（${data.todayCountWithTarget}/10）`,
          'success'
        );
        await fetchHomeState(false);
      } else {
        playCoinFeedback(muted, 'error');
        showToast(data.rejectMsg || '今日助力已达上限', 'error');
      }
    } catch {
      playCoinFeedback(muted, 'error');
      showToast('助力提交失败，请稍后重试', 'error');
    }
  };

  const getDailyHelpUsage = useCallback(() => {
    const current = homeRef.current;
    const limit = Math.max(1, Math.trunc(current?.myAssist.dailyMaxTotal ?? 30));
    const used =
      typeof current?.myAssist.todayHelpedCount === 'number'
        ? Math.max(0, Math.trunc(current.myAssist.todayHelpedCount))
        : (current?.assistedPartners ?? []).reduce(
            (sum, p) => sum + Math.max(0, p.todayHelpedByMe),
            0
          );
    return { used, limit };
  }, []);

  const handleAssistAd = async (
    target: { targetUid?: string; targetShareCode?: string; nickname: string },
    busyUid?: string
  ) => {
    if (isAdMatching) {
      showToast('广告加载中，请稍候', 'info');
      return;
    }
    const usage = getDailyHelpUsage();
    if (usage.used >= usage.limit) {
      showToast(`今日助力次数已达上限（${usage.used}/${usage.limit}），明天再来吧`, 'error');
      return;
    }
    // Web 预览：保留 4 秒模拟广告弹窗；Android 原生端必须完整观看真实激励视频
    if (!isNativeAdAvailable()) {
      setPendingAssistTarget(target);
      setAdSeconds(4);
      setAdModalOpen(true);
      return;
    }
    if (busyUid) setBusyPartnerUid(busyUid);
    setIsAdMatching(true);
    try {
      const result = await showRewardVideo();
      console.log('[ASSIST] 激励视频完成，ECPM:', result.ecpm, '广告位ID:', result.slotId);
      await submitAssistHelp(target, {
        adTransId: `ad_${generateUuid().slice(0, 12)}`,
        adSlotId: result.slotId,
        ecpm: result.ecpm,
        deviceId: getAdDeviceId(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message === '用户中途返回') {
        showToast('广告未看完，完整观看后才能为好友助力', 'error');
      } else if (message === '已有广告正在处理') {
        showToast('广告加载中，请稍候', 'info');
      } else {
        showToast('暂无合适广告匹配，请点击重试', 'error');
      }
    } finally {
      setIsAdMatching(false);
      if (busyUid) setBusyPartnerUid(null);
    }
  };

  const completeAdVideo = async (simulateFail: boolean) => {
    setAdModalOpen(false);
    const assistTarget = pendingAssistTarget;
    setPendingAssistTarget(null);
    if (assistTarget) {
      if (simulateFail) {
        showToast('广告未看完，无法为好友助力', 'error');
        return;
      }
      await submitAssistHelp(assistTarget, {
        adTransId: `ad_${generateUuid().slice(0, 12)}`,
        adSlotId: REWARD_VIDEO_SLOT_ID,
        ecpm: 0,
        deviceId: isNativeAdAvailable() ? getAdDeviceId() : undefined,
      });
      return;
    }
    await submitAdReward({ simulateFail });
  };

  const submitMallBrowse = useCallback(
    async (payload?: { durationSec?: number; slotId?: string; adTransId?: string }) => {
      try {
        const { data } = await prdApi.completeMallBrowse(payload);
        syncServerClock(data.serverNow);
        if (data.accepted) {
          playCoinFeedback(muted, 'success');
          await fetchHomeState(false);
          showToast(
            data.taskStatus === 'READY_WITHDRAW'
              ? '3 项任务已全部达标！快去领取 5.20 元吧'
              : `任务一已完成（当前 ${data.completedCount}/3）`,
            'success'
          );
        } else if (data.rejectMsg) {
          showToast(data.rejectMsg, 'error');
        }
      } catch {
        showToast('提交浏览任务失败，请重试', 'error');
      }
    },
    [fetchHomeState, muted, showToast, syncServerClock]
  );

  const handleCompleteMallBrowse = useCallback(async () => {
    await submitMallBrowse({
      durationSec: 30,
      slotId: MALL_REWARD_SLOT_ID,
      adTransId: `mall_${generateUuid().slice(0, 12)}`,
    });
  }, [submitMallBrowse]);

  const handleOpenMallBrowse = async () => {
    if (!home || home.taskStatus === 'LOCKED_TODAY' || home.dailyTasks.mallBrowse.completed) return;

    // Web 预览保持原有 30 秒模拟浏览弹窗
    if (!isNativeAdAvailable()) {
      setShowMallBrowse(true);
      return;
    }

    if (isMallLoading) return;
    setIsMallLoading(true);
    try {
      console.log('[MALL] 请求激励视频商城 slot=' + MALL_REWARD_SLOT_ID);
      const startedAt = Date.now();
      const result = await CsjAd.openMallWithReward({
        userId: getAdUserId(),
        rewardGold: 100,
        rewardDuration: 30,
        slotId: MALL_REWARD_SLOT_ID,
      });
      const elapsedMs =
        typeof result?.durationMs === 'number' && result.durationMs > 0
          ? result.durationMs
          : Date.now() - startedAt;
      console.log('[MALL] 激励视频商城关闭 slot=' + MALL_REWARD_SLOT_ID + ':', result, 'elapsedMs=' + elapsedMs);
      // 必须由穿山甲确认有效浏览奖励（真实滑动浏览满 30 秒）才完成任务，不能仅凭停留时长判断
      if (result?.rewardVerify) {
        await submitMallBrowse({
          durationSec: 30,
          slotId: MALL_REWARD_SLOT_ID,
          adTransId: `mall_${generateUuid().slice(0, 12)}`,
        });
      } else {
        showToast('需在商城真实滑动浏览满 30 秒才能完成任务，请重新逛逛', 'error');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      console.error('[MALL] 激励视频商城失败:', e);
      showToast(message || '商城加载失败，请稍后重试', 'error');
    } finally {
      setIsMallLoading(false);
    }
  };

  const handleOpenAd = () => {
    if (!home || home.taskStatus === 'LOCKED_TODAY') return;
    if (home.dailyTasks.adProgress.completed) {
      showToast('任务三（广告进度条）已满 100.00%，请继续完成剩余任务', 'success');
      return;
    }
    const roundSnapshot = home.roundNo;
    setAdRoundSnapshot(roundSnapshot);

    // Android 原生端：走穿山甲 GroMore 激励视频广告位匹配（105046430）
    if (isNativeAdAvailable()) {
      if (isAdMatching) return;
      setIsAdMatching(true);
      void (async () => {
        try {
          const result = await showRewardVideo();
          console.log('广告观看成功，ECPM:', result.ecpm, '广告位ID:', result.slotId);
          await submitAdReward({
            simulateFail: false,
            roundNo: roundSnapshot,
            adSlotId: result.slotId,
            ecpm: result.ecpm,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : '';
          if (message === '用户中途返回') {
            showToast('广告未看完，完整观看后才能领取奖励', 'error');
          } else if (message === '已有广告正在处理') {
            showToast('广告加载中，请稍候', 'info');
          } else {
            showToast('暂无合适广告匹配，请点击重试', 'error');
          }
        } finally {
          setIsAdMatching(false);
        }
      })();
      return;
    }

    // Web 预览：保留原 4 秒模拟观看弹窗
    setAdSeconds(4);
    setAdModalOpen(true);
  };

  const handleOpenWithdraw = () => {
    if (!home || !home.dailyTasks.allCompleted || home.taskStatus !== 'READY_WITHDRAW') {
      const missing: string[] = [];
      if (home && !home.dailyTasks.mallBrowse.completed) missing.push('闲逛商城30s');
      if (home && !home.dailyTasks.adProgress.completed) missing.push('看广告满100%');
      if (home && !home.dailyTasks.validInvite.completed) missing.push('邀1位有效新用户');
      showToast(
        missing.length > 0
          ? `还需完成：${missing.join('、')} 后才可领取 5.20 元`
          : '完成今日全部 3 项任务后才可提现',
        'error'
      );
      return;
    }
    setWithdrawRequestId(generateUuid());
    setShowWithdraw(true);
  };

  const handleSubmitWithdraw = async (channel: WithdrawChannel, rapidBurst = false) => {
    if (!home || isWithdrawing) return;
    setIsWithdrawing(true);

    try {
      if (rapidBurst) {
        const results = await Promise.all(
          Array.from({ length: 5 }).map(() =>
            prdApi.applyWithdraw({
              requestId: withdrawRequestId,
              roundNo: home.roundNo,
              channel,
            })
          )
        );
        const primary = results.find((r) => r.data.success && !r.data.idempotentReplay) || results[0];
        const replays = results.filter((r) => r.data.idempotentReplay).length;
        if (primary.data.success) {
          syncServerClock(primary.data.serverNow);
          setShowWithdraw(false);
          setSuccessOrderNo(primary.data.orderNo);
          playCoinFeedback(muted, 'success');
          showToast(`并发 5 次请求已防重拦截：仅生成 1 笔订单（幂等重放 ${replays} 次）`, 'success');
          await fetchHomeState(false);
        } else {
          showToast(primary.data.rejectMsg || '提现失败', 'error');
        }
      } else {
        const { data } = await prdApi.applyWithdraw({
          requestId: withdrawRequestId,
          roundNo: home.roundNo,
          channel,
        });
        syncServerClock(data.serverNow);
        if (data.success) {
          setShowWithdraw(false);
          setSuccessOrderNo(data.orderNo);
          playCoinFeedback(muted, 'success');
          await fetchHomeState(false);
        } else {
          playCoinFeedback(muted, 'error');
          showToast(data.rejectMsg || '提现被拒绝', 'error');
        }
      }
    } catch {
      showToast('提现请求失败，请稍后重试', 'error');
    } finally {
      setIsWithdrawing(false);
      void refreshLogs();
    }
  };

  const refreshHomeSilently = useCallback(() => {
    void fetchHomeState(false).catch(() => {
      // Ignore transient refresh errors
    });
  }, [fetchHomeState]);

  const openFriendsDrawer = () => {
    setShowFriendsDrawer(true);
    refreshHomeSilently();
  };

  const openPosterPage = () => {
    setSubPage('poster');
    scrollAppToTop();
    refreshHomeSilently();
  };

  const handleInviteAction = async (channel: 'wechat' | 'poster' | 'copy') => {
    if (!home) return;
    if (channel === 'poster') {
      openPosterPage();
      return;
    }
    await copyTextWithFallback(
      `快来帮我点一下天天520，一起领5.20元！复制口令打开App：${home.myAssist.shareCode}`
    );
    showToast(
      channel === 'wechat'
        ? `已复制口令 ${home.myAssist.shareCode}，可直接发送给微信好友`
        : `专属口令 ${home.myAssist.shareCode} 已复制`,
      'success'
    );
  };

  const handleInviteBound = (result: { inviterUid: string; inviterNickname?: string }) => {
    setNeedsInviteBind(false);
    setInviteBindDismissed(false);
    setShowInviteBindPrompt(false);
    showToast(
      result.inviterNickname
        ? `已绑定邀请人：${result.inviterNickname}`
        : `邀请人绑定成功：${result.inviterUid}`,
      'success'
    );
    void fetchHomeState(false).catch(() => {
      // Ignore transient refresh errors
    });
  };

  const handleSimulateClipboardPaste = () => {
    const sampleText = '好友发来口令：123456 快帮我点一下！';
    try {
      const rx = new RegExp(clipboardRegex);
      const match = sampleText.match(rx);
      setDetectedCode(match?.[0] || '123456');
    } catch {
      setDetectedCode('123456');
    }
  };

  const handleConfirmClipboardHelp = async () => {
    if (!detectedCode) return;
    const code = detectedCode;
    setDetectedCode(null);
    await handleAssistAd({ targetShareCode: code, nickname: '好友' });
  };

  const handleHelpPartner = async (partner: AssistedPartner) => {
    const current = homeRef.current;
    const partnerNow = current?.assistedPartners.find((p) => p.uid === partner.uid);
    if (partnerNow?.partnerStatus === 'LOCKED_TODAY') {
      showToast('对方今日已领满 5.20 元，明天再来吧', 'error');
      return;
    }
    const perFriendLimit = current?.myAssist.dailyMaxPerFriend ?? 10;
    if (partnerNow && partnerNow.todayHelpedByMe >= perFriendLimit) {
      showToast(`今日已为该好友助力满 ${perFriendLimit} 次啦，明天再来吧`, 'error');
      return;
    }
    await handleAssistAd(
      {
        targetUid: partner.uid,
        targetShareCode: partner.shareCode,
        nickname: partner.nickname,
      },
      partner.uid
    );
  };

  const handleAddAssistFriend = async (friendUid: string): Promise<boolean> => {
    try {
      const { data } = await prdApi.addAssistFriend(friendUid);
      syncServerClock(data.serverNow);
      if (data.accepted && data.friend) {
        playCoinFeedback(muted, 'success');
        setHome((prev) => (prev ? { ...prev, assistedPartners: data.assistedPartners } : prev));
        showToast(
          `已添加【${data.friend.nickname}】为互助好友，双方列表已自动同步`,
          'success'
        );
        void refreshLogs();
        return true;
      }
      playCoinFeedback(muted, 'error');
      showToast(data.rejectMsg || '添加好友失败', 'error');
      return false;
    } catch {
      showToast('添加好友失败，请稍后重试', 'error');
      return false;
    }
  };

  const handleRemoveAssistFriend = async (friendUid: string): Promise<void> => {
    try {
      const { data } = await prdApi.removeAssistFriend(friendUid);
      syncServerClock(data.serverNow);
      setHome((prev) => (prev ? { ...prev, assistedPartners: data.assistedPartners } : prev));
      showToast('已移出好友列表', 'info');
      void refreshLogs();
    } catch {
      showToast('移除好友失败，请稍后重试', 'error');
    }
  };

  const handleLaunchMatrixApp = (app: MatrixAppItem) => {
    if (app.completedToday) return;
    if (!app.installed) {
      showToast(`模拟拉起应用商店：${app.marketUrl}`, 'info');
      void prdApi.toggleMatrixInstall(app.appId).then(async () => {
        await fetchHomeState(false);
        setActiveBridgeApp({ ...app, installed: true });
      });
      return;
    }
    setActiveBridgeApp(app);
  };

  const handleCompleteMatrixOnServer = useCallback(
    async (appId: string) => {
      await prdApi.completeMatrixApp(appId);
      void refreshLogs();
    },
    [refreshLogs]
  );

  const handleReturnFromBridge = async () => {
    setActiveBridgeApp(null);
    await fetchHomeState(true);
  };

  const handleToggleMatrixInstall = async (appId: string) => {
    await prdApi.toggleMatrixInstall(appId);
    await fetchHomeState(false);
  };

  const runDevControl = async (action: string, value?: unknown, toastMsg?: string) => {
    const { data } = await prdApi.devControl(action, value);
    syncServerClock(data.config.serverNow);
    setHome(data.home);
    setApiLogs(data.logs);
    if (action === 'resetAll') {
      setDeviceTamperDays(0);
      setReminderSet(false);
      setEnergyBonus(null);
    }
    if (toastMsg) showToast(toastMsg, 'info');
  };

  const handleSimulateIncomingHelp = async () => {
    const { data } = await prdApi.submitAssist({
      targetUid: '2001',
      mode: 'receive',
      nickname: '钱多多',
    });
    syncServerClock(data.serverNow);
    if (data.accepted) {
      playCoinFeedback(muted, 'coin');
      if (data.helperAdded > 0) {
        setCoinBurstLabel(`+${formatBpsPercent(data.helperAdded, homeRef.current?.progressFull)}`);
        setCoinBurstKey((k) => k + 1);
      }
      showToast(
        `好友[钱多多]为你助力 +${formatBpsPercent(data.helperAdded, homeRef.current?.progressFull)}（今日第 ${data.todayCountWithTarget}/10 次）`,
        'success'
      );
      await fetchHomeState(false);
    } else {
      playCoinFeedback(muted, 'error');
      showToast(data.rejectMsg, 'error');
    }
  };

  const scrollAppToTop = () => {
    window.requestAnimationFrame(() => {
      if (appScrollRef.current && window.innerWidth >= 1024) {
        appScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  };

  // Android hardware/gesture Back button support via History API popstate
  const prevSubPageRef = useRef<SubPage>(null);
  useEffect(() => {
    if (prevSubPageRef.current === null && subPage !== null) {
      try {
        window.history.pushState({ tt520SubPage: subPage }, '');
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
    }
    prevSubPageRef.current = subPage;
  }, [subPage]);

  useEffect(() => {
    const onPopState = () => {
      if (showRules) {
        setShowRules(false);
        return;
      }
      if (showPushSettings) {
        setShowPushSettings(false);
        return;
      }
      if (showFriendsDrawer) {
        setShowFriendsDrawer(false);
        return;
      }
      if (showWithdraw) {
        setShowWithdraw(false);
        return;
      }
      if (subPage !== null) {
        setSubPage(null);
        scrollAppToTop();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [showFriendsDrawer, showPushSettings, showRules, showWithdraw, subPage]);

  const handleTabChange = (tab: MainTab) => {
    setSubPage(null);
    setIsMallSearchOpen(false);
    setActiveTab(tab);
    scrollAppToTop();
    if (authMode && home) {
      void fetchHomeState(false).catch(() => {
        // Ignore transient refresh errors
      });
    }
  };

  const handleOpenWithdrawRecords = () => {
    setLedgerInitialTab('withdraw');
    setSubPage('ledger');
    scrollAppToTop();
  };

  const handleOpenLedger = (tab: LedgerTab) => {
    setLedgerInitialTab(tab);
    setSubPage('ledger');
    scrollAppToTop();
  };

  const handleCopyText = async (text: string, label: string) => {
    await copyTextWithFallback(text);
    showToast(`已复制${label} ${text}`, 'success');
  };

  const dailyMaxTotal = Math.max(1, Math.trunc(home?.myAssist.dailyMaxTotal ?? 30));
  const todayHelpedCount =
    typeof home?.myAssist.todayHelpedCount === 'number'
      ? Math.max(0, Math.trunc(home.myAssist.todayHelpedCount))
      : (home?.assistedPartners ?? []).reduce(
          (sum, p) => sum + Math.max(0, p.todayHelpedByMe),
          0
        );

  if (booting) {
    return (
      <div className="min-h-screen rp-splash-canvas relative overflow-hidden flex flex-col items-center justify-between px-6 pt-16 pb-[max(44px,calc(env(safe-area-inset-bottom)+28px))] text-center select-none">
        {/* Delicate Concentric Rose-Gold Architectural Orbit Rings */}
        <svg
          viewBox="0 0 390 640"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80"
        >
          <defs>
            <linearGradient id="splashOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E11D48" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <circle
            cx="195"
            cy="268"
            r="108"
            fill="none"
            stroke="url(#splashOrbitGrad)"
            strokeWidth="1"
          />
          <circle
            cx="195"
            cy="268"
            r="158"
            fill="none"
            stroke="url(#splashOrbitGrad)"
            strokeWidth="0.9"
            strokeDasharray="3 5"
          />
          <circle
            cx="195"
            cy="268"
            r="218"
            fill="none"
            stroke="url(#splashOrbitGrad)"
            strokeWidth="0.7"
            opacity="0.7"
          />
        </svg>

        {/* Top Spacer for Optical Golden-Ratio Placement */}
        <div className="h-4" aria-hidden="true" />

        {/* Center Jewel-Framed Brand Emblem & Editorial Lockup */}
        <div className="relative z-10 flex flex-col items-center -mt-8 rp-splash-enter">
          <div className="relative flex items-center justify-center">
            {/* Soft Breathing Rose-Gold Halo */}
            <div
              aria-hidden="true"
              className="rp-splash-halo absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(255,86,120,0.28)_0%,rgba(255,196,120,0.16)_46%,transparent_72%)] blur-md"
            />

            {/* Frosted Pearl & Champagne Outer Bezel */}
            <div className="relative p-[4px] rounded-[31px] bg-gradient-to-br from-white via-[#FFF7F8] to-[#FFE7D9] ring-1 ring-white/95 shadow-[0_24px_48px_-14px_rgba(225,29,72,0.34),0_8px_18px_-6px_rgba(245,158,11,0.18)]">
              <div className="relative w-[92px] h-[92px] rounded-[27px] overflow-hidden brand-icon-sheen ring-1 ring-[#FF3B5C]/12">
                <img
                  src={APP_ICON_520}
                  alt="天天520"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.35]"
                />
              </div>
            </div>
          </div>

          <h1 className="mt-6 text-[33px] font-black tracking-[0.06em] leading-[1.15] py-0.5 brand-unified-wordmark">
            天天520
          </h1>

          {/* Refined Hairline-Flanked Brand Tagline */}
          <div className="mt-2.5 flex items-center justify-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-5 h-[1px] bg-gradient-to-r from-transparent to-[#E29DA9]"
            />
            <p className="text-[12.5px] font-medium tracking-[0.26em] text-[#9A727A] pl-[0.26em]">
              天天能赚钱
            </p>
            <span
              aria-hidden="true"
              className="w-5 h-[1px] bg-gradient-to-l from-transparent to-[#E29DA9]"
            />
          </div>
        </div>

        {/* Minimal Silky Bottom Anchor */}
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div
            aria-hidden="true"
            className="w-16 h-[2.5px] rounded-full bg-[#E11D48]/[0.09] overflow-hidden"
          >
            <div className="rp-splash-loader w-7 h-full rounded-full bg-gradient-to-r from-transparent via-[#F43F5E] to-[#FB923C]" />
          </div>
          <span className="text-[10px] font-semibold tracking-[0.3em] text-[#BCA1A7] pl-[0.3em]">
            TIANTIAN 520
          </span>
        </div>
      </div>
    );
  }

  if (!home && initError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF4F6] via-[#FFF9F7] to-[#FFF0EA] flex flex-col items-center justify-center p-6 text-center">
        <div className="relative w-16 h-16 rounded-[20px] overflow-hidden shadow-[0_14px_30px_-10px_rgba(255,46,84,0.38)] ring-2 ring-[#FF3B5C]/15">
          <img
            src={APP_ICON_520}
            alt="天天520"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.35]"
          />
        </div>
        <h2 className="mt-4 text-[16px] font-bold text-[#1F1618]">连接稍有波动</h2>
        <p className="mt-1 text-[12px] text-[#877276]">未能拉取今日任务数据，请重试一下</p>
        <button
          type="button"
          onClick={() => void bootstrapApp()}
          className="mt-5 h-[36px] px-6 rounded-full bg-gradient-to-r from-[#E11D48] to-[#FB6038] text-white text-[13px] font-semibold shadow-[0_8px_20px_-6px_rgba(225,29,72,0.48)] active:scale-95 transition-transform cursor-pointer"
        >
          重新加载
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF3F1] text-[#1F1618]">
      <div className="mx-auto max-w-[1160px] lg:py-8 lg:px-6 lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-8 items-start">
        {/* Primary 《天天520》 Android App Viewport */}
        <div
          className={`w-full min-h-screen lg:min-h-[780px] lg:h-[840px] lg:rounded-[34px] lg:border lg:border-white/90 lg:shadow-[0_28px_72px_-28px_rgba(31,22,24,0.28)] lg:overflow-hidden relative flex flex-col ${
            !authMode
              ? 'rp-splash-canvas'
              : activeTab === 'redpacket' && !subPage
                ? 'redpacket-glass-canvas'
                : 'bg-[#F6F4F4]'
          }`}
        >
          {!authMode ? (
            <LoginPage
              onLoginSuccess={(mode, user) => {
                setAuthMode(mode);
                setShowGuestLoginPrompt(false);
                setActiveTab('redpacket');
                setSubPage(null);
                if (mode === 'wechat') {
                  if (user?.needsInviteBind) {
                    setNeedsInviteBind(true);
                    setInviteBindDismissed(false);
                    setShowInviteBindPrompt(false);
                  }
                  // 登录后使用新 token 重新拉取用户维度首页数据
                  void fetchHomeState(false).catch(() => {
                    // Ignore transient refresh errors
                  });
                }
                showToast(
                  mode === 'wechat'
                    ? user
                      ? `微信登录成功，欢迎 ${user.nickname}！`
                      : '微信登录成功，欢迎回来！'
                    : '已进入游客浏览模式，点击功能需先微信登录',
                  'success'
                );
              }}
            />
          ) : needsInviteBind && !inviteBindDismissed ? (
            <InviteBindGate
              mode="gate"
              officialInviterUid={officialInviterUid}
              onBound={handleInviteBound}
              onSkip={() => setInviteBindDismissed(true)}
            />
          ) : (
            home && (
              <>
                <div
                  className={`flex-1 min-h-0 flex flex-col relative ${
                    isNativeAndroid() &&
                    !(
                      subPage === null &&
                      (activeTab === 'redpacket' || activeTab === 'profile')
                    )
                      ? 'native-android-safe-top'
                      : ''
                  }`}
                  onClickCapture={(e) => {
                    if (authMode === 'guest') {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowGuestLoginPrompt(true);
                    } else if (needsInviteBind) {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowInviteBindPrompt(true);
                    }
                  }}
                >
                  {/* Scrollable main content area */}
                  <div
                    ref={appScrollRef}
                    className="flex-1 lg:overflow-y-auto no-scrollbar flex flex-col"
                  >
                {subPage === 'team' ? (
                  <Suspense fallback={null}>
                    <TeamPage
                      team={home.team}
                      onBack={() => {
                        setSubPage(null);
                        scrollAppToTop();
                      }}
                      onCopyUid={(uid) => void handleCopyText(uid, '成员UID')}
                    />
                  </Suspense>
                ) : subPage === 'ledger' ? (
                  <Suspense fallback={null}>
                    <WithdrawLedgerPage
                      initialTab={ledgerInitialTab}
                      taskStatus={home.taskStatus}
                      withdrawRecords={home.withdrawRecords}
                      team={home.team}
                      onBack={() => {
                        setSubPage(null);
                        scrollAppToTop();
                      }}
                      onGoHomeWithdraw={() => {
                        setSubPage(null);
                        setActiveTab('redpacket');
                        scrollAppToTop();
                        if (home.taskStatus === 'READY_WITHDRAW') {
                          handleOpenWithdraw();
                        }
                      }}
                      onCopyOrderNo={(orderNo) => void handleCopyText(orderNo, '单号')}
                    />
                  </Suspense>
                ) : subPage === 'poster' ? (
                  <Suspense fallback={null}>
                    <InvitePosterPage
                      shareCode={home.myAssist.shareCode}
                      downloadUrl={apkDownloadUrl}
                      progress={home.progress}
                      directRatePct={home.team.directRatePct}
                      indirectRatePct={home.team.indirectRatePct}
                      onBack={() => {
                        setSubPage(null);
                        scrollAppToTop();
                      }}
                      onCopyCode={() => void handleInviteAction('copy')}
                      onToast={showToast}
                    />
                  </Suspense>
                ) : subPage === 'cps_orders' ? (
                  <Suspense fallback={null}>
                    <CpsOrdersPage
                      orders={cpsOrders}
                      initialScope={cpsOrderInitScope}
                      initialStatus={cpsOrderInitStatus}
                      onBack={() => {
                        setSubPage(null);
                        scrollAppToTop();
                      }}
                      onOpenReport={() => {
                        setSubPage('cps_report');
                        scrollAppToTop();
                      }}
                      onToast={(msg) => showToast(msg, 'success')}
                    />
                  </Suspense>
                ) : subPage === 'cps_report' ? (
                  <Suspense fallback={null}>
                    <CpsReportPage
                      orders={cpsOrders}
                      onBack={() => {
                        setSubPage(null);
                        scrollAppToTop();
                      }}
                      onOpenOrders={(scope, status = 'all') => {
                        setCpsOrderInitScope(scope);
                        setCpsOrderInitStatus(status);
                        setSubPage('cps_orders');
                        scrollAppToTop();
                      }}
                    />
                  </Suspense>
                ) : activeTab === 'redpacket' ? (
                  <main className="pb-[92px]">
                    {/* Full-bleed Alipay-caliber curved hero + straddling pill + seamless open-air 「今日任务」 */}
                    <ProgressHub
                      roundNo={home.roundNo}
                      taskStatus={home.taskStatus}
                      progress={home.progress}
                      progressFull={home.progressFull ?? home.dailyTasks.adProgress.progressFull}
                      dailyTasks={home.dailyTasks}
                      lockExpireAt={home.lockExpireAt}
                      calibratedNow={calibratedNow}
                      adHintText={home.adReward.hintText}
                      todayWatchedCount={home.adReward.todayWatchedCount}
                      isWatchingAd={adModalOpen || isAdMatching}
                      isMallLoading={isMallLoading}
                      muted={muted}
                      onToggleMute={() => setMuted((m) => !m)}
                      coinBurstKey={coinBurstKey}
                      coinBurstLabel={coinBurstLabel}
                      onOpenRules={() => setShowRules(true)}
                      onOpenRecords={handleOpenWithdrawRecords}
                      onOpenMobileQa={() => setShowMobileQa(true)}
                      onOpenMallBrowse={() => void handleOpenMallBrowse()}
                      onWatchAd={handleOpenAd}
                      onInviteNewUser={openPosterPage}
                      onSimulateInviteQualified={() =>
                        void runDevControl(
                          'simulateInviteQualified',
                          undefined,
                          '已模拟新客完成注册登录并看完 1 个广告（任务二达标）'
                        )
                      }
                      onScrollToAssist={openPosterPage}
                      onOpenWithdraw={handleOpenWithdraw}
                      onSetReminder={() => {
                        setReminderSet(true);
                        showToast('已开启明日 00:00 开局提醒（模拟通知权限已授权）', 'success');
                      }}
                      reminderSet={reminderSet}
                    />

                    {/* Lower card modules sharing matching margins & rounded-[22px] glass style */}
                    <div className="px-3.5 pt-3 space-y-3">
                      <AssistCenter
                        dailyMaxPerFriend={home.myAssist.dailyMaxPerFriend}
                        dailyMaxTotal={dailyMaxTotal}
                        todayHelpedCount={todayHelpedCount}
                        todayTotalCount={home.myAssist.todayTotalCount}
                        slots={home.myAssist.slots}
                        feed={home.myAssist.feed}
                        partners={home.assistedPartners}
                        progressFull={home.progressFull ?? home.dailyTasks.adProgress.progressFull}
                        onInviteAction={(ch) => void handleInviteAction(ch)}
                        onOpenFriendsDrawer={openFriendsDrawer}
                      />

                      <MatrixAppsList
                        apps={home.matrixApps}
                        onLaunchApp={handleLaunchMatrixApp}
                        onToggleInstalled={(id) => void handleToggleMatrixInstall(id)}
                      />
                    </div>
                  </main>
                ) : activeTab === 'douyin' ||
                  activeTab === 'taobao' ||
                  activeTab === 'pinduoduo' ||
                  activeTab === 'jd' ? (
                  <CpsMallPage
                    key={activeTab}
                    platform={activeTab}
                    onCopyText={(text, label) => void handleCopyText(text, label)}
                    onToast={showToast}
                    onDouyinDirectBuy={(item, coins) => {
                      const prefix =
                        item.platform === 'taobao'
                          ? 'TB'
                          : item.platform === 'pinduoduo'
                            ? 'PDD'
                            : item.platform === 'jd'
                              ? 'JD'
                              : 'DY';
                      const now = Date.now();
                      const newOrder: CpsOrderItem = {
                        id: `ord_${item.platform}_${now}`,
                        orderNo: `${prefix}${now}${Math.floor(100 + Math.random() * 900)}`,
                        platform: item.platform,
                        scope: 'self',
                        status: 'PENDING_SETTLE',
                        productId: item.id,
                        productTitle: item.title,
                        productImage: item.image,
                        shopName: item.shopName,
                        payAmountCents: Math.round(item.priceAfterCoupon * 100),
                        rewardCoins: coins,
                        createdAt: now,
                      };
                      setCpsOrders((prev) => [newOrder, ...prev]);
                      // Reserved backend CPS link conversion call (non-blocking)
                      void prdApi.convertCpsLink({
                        platform: item.platform,
                        productId: item.id,
                        action: 'buy_now',
                      });
                      const platformLabel =
                        item.platform === 'taobao'
                          ? '淘宝'
                          : item.platform === 'pinduoduo'
                            ? '拼多多'
                            : item.platform === 'jd'
                              ? '京东'
                              : '抖音';
                      showToast(
                        `正在跳转${platformLabel}购买，预计返 ${coins.toLocaleString()} 金币已记录到「购物订单 · 即将到账」`,
                        'success'
                      );
                    }}
                    onGoMyCoins={() => {
                      setActiveTab('profile');
                      scrollAppToTop();
                    }}
                    onSearchModeChange={setIsMallSearchOpen}
                  />
                ) : (
                  <MyProfilePage
                    authMode={authMode}
                    goldCoins={goldCoins}
                    cpsOrdersCount={cpsOrders.length}
                    pendingCpsCoins={pendingCpsCoins}
                    shareCode={home.myAssist.shareCode}
                    taskStatus={home.taskStatus}
                    withdrawRecords={home.withdrawRecords}
                    team={home.team}
                    onCopyShareCode={() => void handleInviteAction('copy')}
                    onOpenWithdrawLedger={handleOpenLedger}
                    onOpenCpsOrders={(scope = 'self', status = 'all') => {
                      setCpsOrderInitScope(scope);
                      setCpsOrderInitStatus(status);
                      setSubPage('cps_orders');
                      scrollAppToTop();
                    }}
                    onOpenCpsReport={() => {
                      setSubPage('cps_report');
                      scrollAppToTop();
                    }}
                    onOpenTeam={() => {
                      setSubPage('team');
                      scrollAppToTop();
                    }}
                    onOpenInvitePoster={openPosterPage}
                    onGoHomeAssist={() => {
                      setActiveTab('redpacket');
                      window.setTimeout(() => {
                        document
                          .getElementById('assist-center')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 80);
                    }}
                    onGoHomeWithdraw={() => {
                      setActiveTab('redpacket');
                      scrollAppToTop();
                      handleOpenWithdraw();
                    }}
                    onGoDouyinMall={() => {
                      setActiveTab('douyin');
                      scrollAppToTop();
                    }}
                    onGoMall={(tab) => {
                      setActiveTab(tab);
                      scrollAppToTop();
                    }}
                    onWithdrawCoins={(coins) => {
                      void (async () => {
                        const res = await prdApi.withdrawCoins({
                          requestId: generateUuid(),
                          coins,
                          channel: 'WECHAT',
                        });
                        if (res && !res.success) {
                          playCoinFeedback(muted, 'error');
                          showToast(res.rejectMsg || '金币提现失败，请稍后重试', 'error');
                          return;
                        }
                        setGoldCoins((prev) =>
                          typeof res?.remainingCoins === 'number'
                            ? res.remainingCoins
                            : Math.max(0, prev - coins)
                        );
                        playCoinFeedback(muted, 'success');
                        const yuan = (coins / 1000).toFixed(2);
                        showToast(
                          `金币提现成功！已消耗 ${coins.toLocaleString()} 金币，¥${yuan} 已转入微信零钱`,
                          'success'
                        );
                      })();
                    }}
                    onOpenRules={() => setShowRules(true)}
                    onOpenPushSettings={() => setShowPushSettings(true)}
                    onCheckUpdate={() =>
                      void checkForBModeUpdate(home.abMode, undefined, true)
                    }
                    onSimulateClipboardPaste={handleSimulateClipboardPaste}
                    onContactSupport={() =>
                      void handleCopyText('TT520_VIP', '客服微信号')
                    }
                    onOpenMobileQa={() => setShowMobileQa(true)}
                    onLogout={() => {
                      const uidToUnbind = currentUid;
                      clearAuthToken();
                      clearWeChatProfile();
                      try {
                        localStorage.removeItem('tt520_uid');
                      } catch {
                        // Ignore storage errors
                      }
                      void clearJPushUserAlias();
                      if (jpushInfo.registrationId && uidToUnbind) {
                        void prdApi.unregisterJPushDevice({
                          registrationId: jpushInfo.registrationId,
                          alias: `tt520_u_${uidToUnbind}`,
                        });
                      }
                      setAuthMode(null);
                      setNeedsInviteBind(false);
                      setInviteBindDismissed(false);
                      setShowInviteBindPrompt(false);
                      setSubPage(null);
                      setIsMallSearchOpen(false);
                      setShowPushSettings(false);
                      setShowFriendsDrawer(false);
                    }}
                    onSwitchToWeChatLogin={() => {
                      setAuthMode(null);
                      setNeedsInviteBind(false);
                      setInviteBindDismissed(false);
                      setShowInviteBindPrompt(false);
                      setSubPage(null);
                      setIsMallSearchOpen(false);
                      setShowPushSettings(false);
                      setShowFriendsDrawer(false);
                    }}
                  />
                )}
              </div>

              {/* Floating bottom-right Friends Leaderboard Pendant (Red Packet Home only) */}
              {subPage === null && activeTab === 'redpacket' && (
                <FloatingFriendsButton onOpen={openFriendsDrawer} />
              )}

              {/* Friends Leaderboard & Add Mutual Friend Bottom Sheet */}
              {showFriendsDrawer && (
                <FriendsLeaderboardSheet
                  myUid={currentUid}
                  myWithdrawCount={home.withdrawRecords.length}
                  dailyMaxPerFriend={home.myAssist.dailyMaxPerFriend}
                  dailyMaxTotal={dailyMaxTotal}
                  todayHelpedCount={todayHelpedCount}
                  partners={home.assistedPartners}
                  todaySlots={home.myAssist.slots}
                  busyPartnerUid={busyPartnerUid}
                  onHelpPartner={(p) => void handleHelpPartner(p)}
                  onAddFriend={handleAddAssistFriend}
                  onRemoveFriend={handleRemoveAssistFriend}
                  onCopyMyUid={(uid) => void handleCopyText(uid, '我的 ID')}
                  onClose={() => setShowFriendsDrawer(false)}
                />
              )}

                  {/* Persistent Floating iOS Liquid Glass Bottom Navigation (hidden on dedicated subpages & search mode) */}
                  {subPage === null && !isMallSearchOpen && (
                    <BottomNav
                      activeTab={activeTab}
                      taskStatus={home.taskStatus}
                      onChange={handleTabChange}
                    />
                  )}
                </div>

                {/* Guest Mode Click-Intercept WeChat Login Prompt */}
                {authMode === 'guest' && showGuestLoginPrompt && (
                  <GuestWeChatLoginModal
                    onWeChatLoginSuccess={(user) => {
                      setShowGuestLoginPrompt(false);
                      setAuthMode('wechat');
                      if (user?.needsInviteBind) {
                        setNeedsInviteBind(true);
                        setInviteBindDismissed(false);
                        setShowInviteBindPrompt(false);
                      }
                      void fetchHomeState(false).catch(() => {
                        // Ignore transient refresh errors
                      });
                      showToast(
                        user
                          ? `微信登录成功，欢迎 ${user.nickname}！`
                          : '微信登录成功，已解锁全部功能！',
                        'success'
                      );
                    }}
                    onBackToLogin={() => {
                      setShowGuestLoginPrompt(false);
                      setAuthMode(null);
                      setSubPage(null);
                    }}
                    onClose={() => setShowGuestLoginPrompt(false)}
                  />
                )}

                {/* 已微信登录但暂未填写邀请人 ID：点击任意功能时弹出绑定提示 */}
                {authMode === 'wechat' && needsInviteBind && showInviteBindPrompt && (
                  <InviteBindGate
                    mode="prompt"
                    officialInviterUid={officialInviterUid}
                    onBound={handleInviteBound}
                    onClose={() => setShowInviteBindPrompt(false)}
                  />
                )}

                {/* Foreground JPush Notification Banner (Tap to Deep-Link Route) */}
                {activePushBanner && (
                  <PushBannerToast
                    message={activePushBanner}
                    onOpen={handleOpenPushMessage}
                    onClose={() => setActivePushBanner(null)}
                  />
                )}

                {/* Push Notification Settings Sheet */}
                {showPushSettings && (
                  <PushSettingsSheet
                    enabled={pushEnabled}
                    registrationId={jpushInfo.registrationId}
                    vendor={jpushInfo.vendor}
                    sdkConnected={jpushInfo.sdkConnected}
                    appVersion={appVersion}
                    onToggleEnable={() => {
                      void (async () => {
                        if (!pushEnabled) {
                          const granted = await requestJPushPermission();
                          setPushEnabled(granted);
                          setSavedPushPreference(granted);
                          if (jpushInfo.registrationId) {
                            void prdApi.registerJPushDevice({
                              registrationId: jpushInfo.registrationId,
                              alias: `tt520_u_${currentUid}`,
                              tags: ['mode_B', isNativeAndroid() ? 'android' : 'web'],
                              platform: isNativeAndroid() ? 'android' : 'web',
                              vendor: jpushInfo.vendor,
                              appVersion: appVersion.versionName,
                              notificationsEnabled: granted,
                            });
                          }
                          showToast(
                            granted ? '已开启极光消息推送提醒' : '请在系统设置中开启通知权限',
                            granted ? 'success' : 'info'
                          );
                        } else {
                          setPushEnabled(false);
                          setSavedPushPreference(false);
                          showToast('已暂停应用内消息推送', 'info');
                        }
                      })();
                    }}
                    onOpenSystemSettings={() => {
                      void openDeviceNotificationSettings().then((opened) => {
                        if (!opened) {
                          showToast('打包为 Android APK 后将直接跳转手机系统通知设置页', 'info');
                        }
                      });
                    }}
                    onCopyRegistrationId={() => {
                      if (jpushInfo.registrationId) {
                        void handleCopyText(jpushInfo.registrationId, '极光 RegistrationID');
                      }
                    }}
                    onCheckUpdate={() =>
                      void checkForBModeUpdate(home.abMode, undefined, true)
                    }
                    onClose={() => setShowPushSettings(false)}
                  />
                )}

                {/* B-Mode App Version Auto-Update Modal */}
                {pendingUpdate && (
                  <AppUpdateModal
                    currentVersion={appVersion}
                    update={pendingUpdate}
                    onDismiss={() => {
                      if (!pendingUpdate.forceUpdate) {
                        try {
                          sessionStorage.setItem(
                            'tt520_dismissed_update_code',
                            String(pendingUpdate.latestVersionCode)
                          );
                        } catch {
                          // Ignore storage errors
                        }
                        setPendingUpdate(null);
                      }
                    }}
                    onCompleted={(msg) => {
                      showToast(msg, 'success');
                      if (pendingUpdate.channel === 'HOT_BUNDLE') {
                        setAppVersion({
                          versionCode: pendingUpdate.latestVersionCode,
                          versionName: pendingUpdate.latestVersionName,
                        });
                      }
                    }}
                  />
                )}
              </>
            )
          )}
        </div>

        {/* Desktop Mode B QA Console */}
        <div className="hidden lg:block sticky top-8">
          <Suspense fallback={null}>
            <QaInspectorPanel
              home={home}
              timeOffsetMs={timeOffsetDisplay}
              deviceTamperDays={deviceTamperDays}
              apiLogs={apiLogs}
              onSetProgress={(bps) => {
                const full = resolveProgressFull(home?.progressFull);
                void runDevControl(
                  'setProgress',
                  bps,
                  `服务端进度已设为 ${bps}/${full} (${formatBpsPercent(bps, full)})`
                );
              }}
              onCompleteMallTask={() =>
                void runDevControl('completeMallTask', undefined, '任务一（闲逛商城 30s）已完成')
              }
              onSimulateInviteQualified={() =>
                void runDevControl('simulateInviteQualified', undefined, '任务二（有效新客看完1个广告）已完成')
              }
              onCompleteAllTasks={() =>
                void runDevControl('completeAllTasks', undefined, '3/3 全部任务已达标，现可立即提现 5.20 元')
              }
              onAdvanceMidnight={() =>
                void runDevControl('advanceMidnight', undefined, '已模拟跨越服务器 00:00，全部 3 项任务与进度已重置')
              }
              onToggleClockTamper={() => {
                setDeviceTamperDays((d) => {
                  const next = d === 0 ? 1 : 0;
                  showToast(
                    next > 0
                      ? '已将本地显示时间调快 +1 天；倒计时基于 serverNow 校准不受影响'
                      : '已恢复本地系统时间',
                    'info'
                  );
                  return next;
                });
              }}
              onSimulateIncomingHelp={() => void handleSimulateIncomingHelp()}
              onFillIncomingLimit={() =>
                void runDevControl('fillIncomingLimit', undefined, '已将好友[钱多多]今日助力次数设为 9/10，再点助力即可验证上限拦截')
              }
              onResetAll={() => void runDevControl('resetAll', undefined, '演示数据已重置到初始状态')}
              appVersionLabel={`v${appVersion.versionName} (${appVersion.versionCode})`}
              jpushRegistrationId={jpushInfo.registrationId}
              onSimulateUpdate={handleSimulateUpdate}
              onSimulateJPush={handleSimulateJPush}
            />
          </Suspense>
        </div>
      </div>

      {/* Mobile QA Drawer */}
      {showMobileQa && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end lg:hidden">
          <div className="w-full max-h-[88vh] overflow-y-auto soft-scroll rounded-t-3xl animate-sheet-up">
            <Suspense fallback={null}>
              <QaInspectorPanel
                home={home}
                timeOffsetMs={timeOffsetDisplay}
                deviceTamperDays={deviceTamperDays}
                apiLogs={apiLogs}
                onSetProgress={(bps) => {
                  void runDevControl('setProgress', bps);
                  setShowMobileQa(false);
                }}
                onCompleteMallTask={() => {
                  void runDevControl('completeMallTask', undefined, '任务一（闲逛商城 30s）已完成');
                  setShowMobileQa(false);
                }}
                onSimulateInviteQualified={() => {
                  void runDevControl('simulateInviteQualified', undefined, '任务二（有效新客看完1个广告）已完成');
                  setShowMobileQa(false);
                }}
                onCompleteAllTasks={() => {
                  void runDevControl('completeAllTasks', undefined, '3/3 全部任务已达标，现可立即提现 5.20 元');
                  setShowMobileQa(false);
                }}
                onAdvanceMidnight={() => {
                  void runDevControl('advanceMidnight', undefined, '已模拟跨越服务器 00:00，全部任务已重置');
                  setShowMobileQa(false);
                }}
                onToggleClockTamper={() => setDeviceTamperDays((d) => (d === 0 ? 1 : 0))}
                onSimulateIncomingHelp={() => {
                  void handleSimulateIncomingHelp();
                  setShowMobileQa(false);
                }}
                onFillIncomingLimit={() => {
                  void runDevControl('fillIncomingLimit', undefined, '已设为 9/10，再点好友助力可验证第 11 次拦截');
                  setShowMobileQa(false);
                }}
                onResetAll={() => {
                  void runDevControl('resetAll');
                  setShowMobileQa(false);
                }}
                appVersionLabel={`v${appVersion.versionName} (${appVersion.versionCode})`}
                jpushRegistrationId={jpushInfo.registrationId}
                onSimulateUpdate={(force) => {
                  handleSimulateUpdate(force);
                  setShowMobileQa(false);
                }}
                onSimulateJPush={(preset) => {
                  handleSimulateJPush(preset);
                  setShowMobileQa(false);
                }}
                onCloseMobile={() => setShowMobileQa(false)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Interactive Modals */}
      {showRules && <RulesSheet onClose={() => setShowRules(false)} />}
      {showRecords && home && (
        <RecordsSheet records={home.withdrawRecords} onClose={() => setShowRecords(false)} />
      )}
      {showWithdraw && (
        <WithdrawModal
          requestId={withdrawRequestId}
          isSubmitting={isWithdrawing}
          onSubmit={(ch, burst) => void handleSubmitWithdraw(ch, burst)}
          onClose={() => setShowWithdraw(false)}
        />
      )}
      {successOrderNo && (
        <WithdrawSuccessModal orderNo={successOrderNo} onClose={() => setSuccessOrderNo(null)} />
      )}
      {detectedCode && (
        <ClipboardInviteModal
          shareCode={detectedCode}
          onConfirm={() => void handleConfirmClipboardHelp()}
          onClose={() => setDetectedCode(null)}
        />
      )}
      {showPoster && home && (
        <PosterModal
          shareCode={home.myAssist.shareCode}
          progress={home.progress}
          onCopy={() => {
            void handleInviteAction('copy');
            setShowPoster(false);
          }}
          onSaved={() => showToast('专属邀请海报已导出为 PNG 图片', 'success')}
          onClose={() => setShowPoster(false)}
        />
      )}
      {adModalOpen && (
        <AdVideoModal
          secondsLeft={adSeconds}
          onForceFail={() => void completeAdVideo(true)}
          onFinishNow={() => void completeAdVideo(false)}
        />
      )}
      {showMallBrowse && (
        <Suspense fallback={null}>
          <MallBrowseModal
            durationSec={30}
            onComplete={handleCompleteMallBrowse}
            onClose={() => setShowMallBrowse(false)}
          />
        </Suspense>
      )}
      {activeBridgeApp && (
        <Suspense fallback={null}>
          <MatrixBridgeOverlay
            app={activeBridgeApp}
            uid={currentUid}
            onCompleteOnServer={handleCompleteMatrixOnServer}
            onReturnToMain={() => void handleReturnFromBridge()}
          />
        </Suspense>
      )}
      {energyBonus && (
        <BridgeEnergyModal bonus={energyBonus} onClose={() => setEnergyBonus(null)} />
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed ${
            subPage ? 'bottom-5' : 'bottom-[84px] lg:bottom-5'
          } left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] sm:max-w-md px-4 py-2.5 rounded-2xl text-xs font-bold shadow-xl transition-all ${
            toast.tone === 'error'
              ? 'bg-[#B91C1C] text-white'
              : toast.tone === 'success'
                ? 'bg-[#0F766E] text-white'
                : 'bg-[#1F1618] text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
