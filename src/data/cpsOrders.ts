import type {
  CpsOrderItem,
  CpsOrderPlatform,
  CpsReportPeriod,
  CpsReportResponse,
} from '../types/prd';
import { CPS_PRODUCT_IMAGES } from '../utils/assets';

const NOW = Date.now();
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

/**
 * Local fallback sample CPS orders covering self-purchase & team (direct/indirect) orders
 * across Douyin, Taobao, Pinduoduo, JD and all 3 settlement statuses (PENDING_SETTLE / SETTLED / INVALID).
 * Replaced seamlessly once GET /api/v1/cps/orders returns live data from backend.
 */
export const INITIAL_CPS_ORDERS: CpsOrderItem[] = [
  // Today - Self - Pending Settle (Douyin)
  {
    id: 'ord_dy_001',
    orderNo: 'DY202612310845291038',
    platform: 'douyin',
    scope: 'self',
    status: 'PENDING_SETTLE',
    productId: 'dy_1',
    productTitle: '透亮玻尿酸修护精华液 30ml 补水保湿提亮肌肤',
    productImage: CPS_PRODUCT_IMAGES.serum,
    shopName: '澄肌官方旗舰店',
    payAmountCents: 8990,
    rewardCoins: 13350,
    createdAt: NOW - 2 * HOUR,
  },
  // Today - Team Direct - Pending Settle (JD)
  {
    id: 'ord_jd_002',
    orderNo: 'JD294810573920184',
    platform: 'jd',
    scope: 'team',
    status: 'PENDING_SETTLE',
    productId: 'jd_3',
    productTitle: '高速负离子护发吹风机 珍珠粉礼盒套装',
    productImage: CPS_PRODUCT_IMAGES.hairDryer,
    shopName: '京东个护自营店',
    payAmountCents: 22900,
    rewardCoins: 2519,
    orderBaseCoins: 25190,
    createdAt: NOW - 3 * HOUR,
    buyerNickname: '林小晴',
    teamTier: 'DIRECT',
    teamRatePct: 10,
  },
  // Yesterday - Self - Settled (Taobao)
  {
    id: 'ord_tb_003',
    orderNo: 'TB3849201756392841',
    platform: 'taobao',
    scope: 'self',
    status: 'SETTLED',
    productId: 'tb_2',
    productTitle: '主动降噪真无线蓝牙耳机 珠光白长续航版',
    productImage: CPS_PRODUCT_IMAGES.earbuds,
    shopName: '音律官方旗舰店',
    payAmountCents: 16900,
    rewardCoins: 18590,
    createdAt: NOW - 1 * DAY - 2 * HOUR,
    settledAt: NOW - 5 * HOUR,
  },
  // Yesterday - Team Indirect - Pending Settle (Pinduoduo)
  {
    id: 'ord_pdd_004',
    orderNo: 'PDD261230-492817403812',
    platform: 'pinduoduo',
    scope: 'team',
    status: 'PENDING_SETTLE',
    productId: 'pdd_4',
    productTitle: '真无线主动降噪蓝牙耳机 高清音质长续航',
    productImage: CPS_PRODUCT_IMAGES.earbuds,
    shopName: '潮玩数码百亿补贴仓',
    payAmountCents: 11400,
    rewardCoins: 627,
    orderBaseCoins: 12540,
    createdAt: NOW - 1 * DAY - 4 * HOUR,
    buyerNickname: '程远',
    teamTier: 'INDIRECT',
    teamRatePct: 5,
  },
  // Earlier this month - Self - Settled (Pinduoduo)
  {
    id: 'ord_pdd_005',
    orderNo: 'PDD261224-882019471630',
    platform: 'pinduoduo',
    scope: 'self',
    status: 'SETTLED',
    productId: 'pdd_1',
    productTitle: '每日坚果冻干草莓混合装 750g 顺丰包邮',
    productImage: CPS_PRODUCT_IMAGES.snacks,
    shopName: '优食官方补贴店',
    payAmountCents: 3990,
    rewardCoins: 4790,
    createdAt: NOW - 5 * DAY,
    settledAt: NOW - 2 * DAY,
  },
  // Earlier this month - Self - Invalid / Refunded (Taobao)
  {
    id: 'ord_tb_006',
    orderNo: 'TB3849174620185932',
    platform: 'taobao',
    scope: 'self',
    status: 'INVALID',
    productId: 'tb_1',
    productTitle: '天猫旗舰 帆布拼植鞣皮大容量通勤托特包',
    productImage: CPS_PRODUCT_IMAGES.tote,
    shopName: '米白原创设计馆',
    payAmountCents: 12300,
    rewardCoins: 14760,
    createdAt: NOW - 6 * DAY,
    invalidReason: '买家已申请全额退款，预估金币已失效',
  },
  // Earlier this month - Team Direct - Settled (Douyin)
  {
    id: 'ord_dy_007',
    orderNo: 'DY202612221420389104',
    platform: 'douyin',
    scope: 'team',
    status: 'SETTLED',
    productId: 'dy_2',
    productTitle: '高速负离子护发吹风机 低噪速干恒温不伤发',
    productImage: CPS_PRODUCT_IMAGES.hairDryer,
    shopName: '初光生活电器',
    payAmountCents: 19900,
    rewardCoins: 2180,
    orderBaseCoins: 21800,
    createdAt: NOW - 8 * DAY,
    settledAt: NOW - 3 * DAY,
    buyerNickname: '阿哲同学',
    teamTier: 'DIRECT',
    teamRatePct: 10,
  },
  // Earlier this month - Team Direct - Invalid / Refunded (JD)
  {
    id: 'ord_jd_008',
    orderNo: 'JD294801948271630',
    platform: 'jd',
    scope: 'team',
    status: 'INVALID',
    productId: 'jd_2',
    productTitle: '奶白小型意式美式滴滤咖啡机 家用办公款',
    productImage: CPS_PRODUCT_IMAGES.coffee,
    shopName: '京东家电自营店',
    payAmountCents: 21900,
    rewardCoins: 2409,
    orderBaseCoins: 24090,
    createdAt: NOW - 9 * DAY,
    buyerNickname: '周明轩',
    teamTier: 'DIRECT',
    teamRatePct: 10,
    invalidReason: '下级订单发生售后退货，分成金币已取消',
  },
  // Last month - Self - Settled (JD)
  {
    id: 'ord_jd_009',
    orderNo: 'JD294718293019482',
    platform: 'jd',
    scope: 'self',
    status: 'SETTLED',
    productId: 'jd_1',
    productTitle: '主动降噪真无线蓝牙耳机 珠光白长续航版',
    productImage: CPS_PRODUCT_IMAGES.earbuds,
    shopName: '京东自营影音馆',
    payAmountCents: 19900,
    rewardCoins: 19900,
    createdAt: NOW - 34 * DAY,
    settledAt: NOW - 27 * DAY,
  },
  // Last month - Team Direct - Settled (Taobao)
  {
    id: 'ord_tb_010',
    orderNo: 'TB3847102938475610',
    platform: 'taobao',
    scope: 'team',
    status: 'SETTLED',
    productId: 'tb_4',
    productTitle: '奶白不锈钢滴滤咖啡机 赠拉花陶瓷咖啡杯',
    productImage: CPS_PRODUCT_IMAGES.coffee,
    shopName: '慢调电器旗舰店',
    payAmountCents: 18900,
    rewardCoins: 2079,
    orderBaseCoins: 20790,
    createdAt: NOW - 36 * DAY,
    settledAt: NOW - 29 * DAY,
    buyerNickname: '林小晴',
    teamTier: 'DIRECT',
    teamRatePct: 10,
  },
];

function matchesPeriod(timestamp: number, period: CpsReportPeriod, nowTs: number): boolean {
  const nowDate = new Date(nowTs);
  const startOfToday = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - DAY;
  const startOfMonth = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).getTime();
  const startOfLastMonth = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 1).getTime();

  switch (period) {
    case 'today':
      return timestamp >= startOfToday;
    case 'yesterday':
      return timestamp >= startOfYesterday && timestamp < startOfToday;
    case 'month':
      return timestamp >= startOfMonth;
    case 'last_month':
      return timestamp >= startOfLastMonth && timestamp < startOfMonth;
  }
}

export function computeCpsReportFromOrders(
  orders: CpsOrderItem[],
  period: CpsReportPeriod,
  nowTs = Date.now()
): CpsReportResponse {
  let totalSettledCoins = 0;
  let pendingCoins = 0;

  for (const ord of orders) {
    if (ord.status === 'SETTLED') totalSettledCoins += ord.rewardCoins;
    else if (ord.status === 'PENDING_SETTLE') pendingCoins += ord.rewardCoins;
  }

  const periodValidOrders = orders.filter(
    (ord) => ord.status !== 'INVALID' && matchesPeriod(ord.createdAt, period, nowTs)
  );

  const selfList = periodValidOrders.filter((o) => o.scope === 'self');
  const teamList = periodValidOrders.filter((o) => o.scope === 'team');

  const platforms: CpsOrderPlatform[] = ['douyin', 'taobao', 'pinduoduo', 'jd'];
  const platformBreakdown = platforms.map((platform) => {
    const matched = periodValidOrders.filter((o) => o.platform === platform);
    return {
      platform,
      orderCount: matched.length,
      rewardCoins: matched.reduce((acc, o) => acc + o.rewardCoins, 0),
    };
  });

  return {
    totalSettledCoins,
    pendingCoins,
    period,
    effective: {
      orderCount: periodValidOrders.length,
      rewardCoins: periodValidOrders.reduce((acc, o) => acc + o.rewardCoins, 0),
    },
    selfOrders: {
      orderCount: selfList.length,
      rewardCoins: selfList.reduce((acc, o) => acc + o.rewardCoins, 0),
    },
    teamOrders: {
      orderCount: teamList.length,
      rewardCoins: teamList.reduce((acc, o) => acc + o.rewardCoins, 0),
    },
    platformBreakdown,
  };
}
