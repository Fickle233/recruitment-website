/**
 * 承德本地门户 — 五大一级分类 + 二级细分类
 * publish_category / nav_section 与顶部导航五大类 slug 一致
 */

const NAV_PRIMARY = [
  { slug: "home", label: "首页", path: "/" },
  { slug: "recruitment", label: "招聘", path: "/recruitment" },
  { slug: "tourism_food", label: "文旅美食", path: "/tourism-food" },
  { slug: "entertainment", label: "休闲娱乐", path: "/entertainment" },
  { slug: "convenience", label: "便民服务", path: "/convenience" },
  { slug: "news", label: "综合资讯", path: "/news" },
];

/** 五大发布一级分类（与导航一致，不含首页） */
const PUBLISH_CATEGORIES = [
  { slug: "recruitment", label: "招聘", icon: "briefcase" },
  { slug: "tourism_food", label: "文旅美食", icon: "mountain" },
  { slug: "entertainment", label: "休闲娱乐", icon: "game" },
  { slug: "convenience", label: "便民服务", icon: "home" },
  { slug: "news", label: "综合资讯", icon: "news" },
];

/** 旧版 7 大类 slug → 五大类（兼容历史数据） */
const LEGACY_PUBLISH_MAP = {
  workplace: "recruitment",
  tourism_local: "tourism_food",
  life_service: "convenience",
  decoration: "convenience",
  auto: "convenience",
  digital_pet_office: "convenience",
  agri_secondhand_wedding: "convenience",
};

/**
 * 二级分类 — publish / nav 均归属五大一级类
 */
const SUB_CATEGORIES = [
  // —— 招聘 ——
  { slug: "enterprise_hire", label: "企业招工", nav: "recruitment", publish: "recruitment", group: "基础求职招聘" },
  { slug: "personal_job", label: "个人求职", nav: "recruitment", publish: "recruitment", group: "基础求职招聘" },
  { slug: "part_time", label: "兼职临时工", nav: "recruitment", publish: "recruitment", group: "基础求职招聘" },
  { slug: "labor_dispatch", label: "劳务外派", nav: "recruitment", publish: "recruitment", group: "基础求职招聘" },
  { slug: "accounting_tax", label: "会计税务", nav: "recruitment", publish: "recruitment", group: "商务职场服务" },
  { slug: "legal", label: "律师法务", nav: "recruitment", publish: "recruitment", group: "商务职场服务" },
  { slug: "skill_training", label: "技能培训", nav: "recruitment", publish: "recruitment", group: "教育培训" },
  { slug: "interest_class", label: "兴趣文体班", nav: "recruitment", publish: "recruitment", group: "教育培训" },
  { slug: "exam_education", label: "公考考研学历", nav: "recruitment", publish: "recruitment", group: "教育培训" },
  { slug: "tutoring", label: "家教课外辅导", nav: "recruitment", publish: "recruitment", group: "教育培训" },

  // —— 文旅美食 ——
  { slug: "scenic", label: "承德本地景区", nav: "tourism_food", publish: "tourism_food", group: "文旅" },
  { slug: "food_explore", label: "特色美食探店", nav: "tourism_food", publish: "tourism_food", group: "美食" },
  { slug: "restaurant", label: "餐饮商家入驻", nav: "tourism_food", publish: "tourism_food", group: "美食" },
  { slug: "hotel_homestay", label: "宾馆日租民宿", nav: "tourism_food", publish: "tourism_food", group: "住宿" },
  { slug: "local_specialty", label: "承德特产", nav: "tourism_food", publish: "tourism_food", group: "特产" },

  // —— 休闲娱乐 ——
  { slug: "leisure_place", label: "线下休闲场所", nav: "entertainment", publish: "entertainment", group: "休闲" },
  { slug: "culture_event", label: "文娱活动汇总", nav: "entertainment", publish: "entertainment", group: "休闲" },
  { slug: "wedding_photo", label: "摄影航拍", nav: "entertainment", publish: "entertainment", group: "婚庆" },
  { slug: "wedding_hotel", label: "婚宴饭店", nav: "entertainment", publish: "entertainment", group: "婚庆" },
  { slug: "wedding_company", label: "婚庆公司", nav: "entertainment", publish: "entertainment", group: "婚庆" },

  // —— 便民服务 ——
  { slug: "house_rent", label: "房屋租售", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "appliance_repair", label: "家电维修", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "moving", label: "搬家清运", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "cleaning", label: "保洁家政", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "plumbing", label: "管道疏通", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "locksmith", label: "开锁上门", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "pest_control", label: "驱虫消杀", nav: "convenience", publish: "convenience", group: "便民" },
  { slug: "decoration_company", label: "装饰公司", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "building_material", label: "建材供应", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "door_window", label: "门窗护栏", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "custom_home", label: "全屋定制", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "furniture", label: "家电家具", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "engineering_rent", label: "工程车租赁", nav: "convenience", publish: "convenience", group: "装修建材" },
  { slug: "car_trade", label: "车辆交易", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "car_rent", label: "车辆租赁", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "car_repair", label: "维修保养", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "car_rescue", label: "车辆救援", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "driving_school", label: "驾校", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "car_insurance", label: "车险", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "car_accessory", label: "汽车饰品", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "traffic_violation", label: "违章查询", nav: "convenience", publish: "convenience", group: "车辆服务" },
  { slug: "digital_trade", label: "数码交易", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "phone_number", label: "手机靓号", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "digital_repair", label: "数码维修", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "phone_accessory", label: "手机饰品", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "pet_trade", label: "宠物交易", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "pet_hospital", label: "宠物医院", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "pet_food", label: "宠物食品", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "pet_supplies", label: "宠物用品", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "computer_tablet", label: "电脑平板", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "cctv_install", label: "监控安装", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "office_supplies", label: "办公用具", nav: "convenience", publish: "convenience", group: "数码宠物办公" },
  { slug: "farm_trade", label: "农产交易", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "planting", label: "种植业", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "breeding", label: "养殖业", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "farm_machinery", label: "农业机械", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_vehicle", label: "汽摩二手", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_tricycle", label: "电动三轮", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_digital", label: "二手数码", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_furniture", label: "二手家电家具", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_pet", label: "二手宠物", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_phone_number", label: "二手靓号", nav: "convenience", publish: "convenience", group: "农业二手" },
  { slug: "used_clothing", label: "服装鞋帽", nav: "convenience", publish: "convenience", group: "农业二手" },

  // —— 综合资讯 ——
  { slug: "local_notice", label: "本地公告通知", nav: "news", publish: "news", group: "资讯" },
  { slug: "gov_activity", label: "政府惠民活动", nav: "news", publish: "news", group: "资讯" },
  { slug: "city_policy", label: "城市便民政策", nav: "news", publish: "news", group: "资讯" },
  { slug: "emergency", label: "防灾应急科普", nav: "news", publish: "news", group: "资讯" },
];

/** 二级分类展示图标（emoji，用于首页热门类目等） */
const SUB_CATEGORY_ICONS = {
  enterprise_hire: "💼",
  personal_job: "👤",
  part_time: "⏱️",
  labor_dispatch: "🚚",
  accounting_tax: "📊",
  legal: "⚖️",
  skill_training: "🎓",
  interest_class: "🎨",
  exam_education: "📚",
  tutoring: "✏️",
  scenic: "🏔️",
  food_explore: "🍜",
  restaurant: "🍽️",
  hotel_homestay: "🏨",
  local_specialty: "🎁",
  leisure_place: "🎡",
  culture_event: "🎭",
  wedding_photo: "📷",
  wedding_hotel: "💒",
  wedding_company: "💐",
  house_rent: "🏠",
  appliance_repair: "🔧",
  moving: "📦",
  cleaning: "🧹",
  plumbing: "🚿",
  locksmith: "🔑",
  pest_control: "🐛",
  decoration_company: "🪚",
  building_material: "🧱",
  door_window: "🪟",
  custom_home: "🛋️",
  furniture: "🪑",
  engineering_rent: "🚜",
  car_trade: "🚗",
  car_rent: "🚙",
  car_repair: "🔩",
  car_rescue: "🆘",
  driving_school: "🪪",
  car_insurance: "🛡️",
  car_accessory: "🎀",
  traffic_violation: "🚦",
  digital_trade: "📱",
  phone_number: "📞",
  digital_repair: "🛠️",
  phone_accessory: "📲",
  pet_trade: "🐾",
  pet_hospital: "🏥",
  pet_food: "🦴",
  pet_supplies: "🐕",
  computer_tablet: "💻",
  cctv_install: "📹",
  office_supplies: "📎",
  farm_trade: "🌾",
  planting: "🌱",
  breeding: "🐄",
  farm_machinery: "🚜",
  used_vehicle: "🏍️",
  used_tricycle: "🛺",
  used_digital: "♻️",
  used_furniture: "🛏️",
  used_pet: "🐈",
  used_phone_number: "📱",
  used_clothing: "👕",
  local_notice: "📢",
  gov_activity: "🎉",
  city_policy: "📋",
  emergency: "⚠️",
};

const NAV_CATEGORY_ICONS = {
  recruitment: "💼",
  tourism_food: "🏔️",
  entertainment: "🎮",
  convenience: "🏠",
  news: "📰",
};

function getSubIcon(subSlug) {
  if (String(subSlug).startsWith("csub_")) return "✨";
  if (SUB_CATEGORY_ICONS[subSlug]) return SUB_CATEGORY_ICONS[subSlug];
  const sub = getSubBySlug(subSlug);
  if (sub?.nav && NAV_CATEGORY_ICONS[sub.nav]) return NAV_CATEGORY_ICONS[sub.nav];
  return "📌";
}

const NAV_SECTION_MAP = {
  recruitment: "recruitment",
  tourism_food: "tourism_food",
  entertainment: "entertainment",
  convenience: "convenience",
  news: "news",
  ...LEGACY_PUBLISH_MAP,
};

function normalizePublishCategory(slug) {
  if (!slug) return "convenience";
  return LEGACY_PUBLISH_MAP[slug] || slug;
}

function getSubBySlug(slug) {
  return SUB_CATEGORIES.find((s) => s.slug === slug) || null;
}

function getSubsByNav(navSlug) {
  const nav = normalizePublishCategory(navSlug);
  return SUB_CATEGORIES.filter((s) => s.nav === nav);
}

function getSubsByPublish(publishSlug) {
  const pub = normalizePublishCategory(publishSlug);
  return SUB_CATEGORIES.filter((s) => s.publish === pub);
}

function getDefaultSubForPublish(publishSlug) {
  const subs = getSubsByPublish(publishSlug);
  return subs[0]?.slug || "enterprise_hire";
}

function getNavLabel(navSlug) {
  const n = NAV_PRIMARY.find((x) => x.slug === navSlug);
  return n?.label || navSlug;
}

function getPublishLabel(publishSlug) {
  const p = normalizePublishCategory(publishSlug);
  const n = PUBLISH_CATEGORIES.find((x) => x.slug === p);
  return n?.label || publishSlug;
}

function getNavPath(navSlug) {
  const n = NAV_PRIMARY.find((x) => x.slug === navSlug);
  return n?.path || "/";
}

function validateSubForPublish(publishSlug, subSlug) {
  const pub = normalizePublishCategory(publishSlug);
  const sub = getSubBySlug(subSlug);
  if (!sub) return "无效的二级分类";
  if (sub.publish !== pub) return "二级分类与所选一级分类不匹配";
  return null;
}

function resolveNavSection(publishCategory, subCategory) {
  const sub = getSubBySlug(subCategory);
  if (sub) return sub.nav;
  return normalizePublishCategory(publishCategory);
}

function formatHotSubEntry(subSlug, count) {
  const sub = getSubBySlug(subSlug);
  if (!sub) return null;
  return {
    slug: sub.slug,
    label: sub.label,
    icon: getSubIcon(sub.slug),
    count: Number(count) || 0,
    nav: sub.nav,
    path: `${getNavPath(sub.nav)}?sub=${sub.slug}`,
  };
}

/** 无发布数据时的默认热门二级类（前 8 个常用） */
const DEFAULT_HOT_SUBS = [
  "enterprise_hire",
  "house_rent",
  "food_explore",
  "cleaning",
  "scenic",
  "part_time",
  "car_repair",
  "local_notice",
];

function getPublishFilterSlugs(publishSlug) {
  const norm = normalizePublishCategory(publishSlug);
  const slugs = new Set([norm]);
  for (const [legacy, mapped] of Object.entries(LEGACY_PUBLISH_MAP)) {
    if (mapped === norm) slugs.add(legacy);
  }
  return [...slugs];
}

/**
 * 首页全功能导航树：五大一级 + 分组二级（去重 slug）
 * @param {Record<string, Array<{slug,label,group?,is_custom?}>>} customSubsByPublish
 */
function buildFullSitemap(customSubsByPublish = {}) {
  return PUBLISH_CATEGORIES.map((cat) => {
    const systemSubs = getSubsByPublish(cat.slug);
    const customSubs = customSubsByPublish[cat.slug] || [];
    const seen = new Set();
    const groups = new Map();

    for (const s of [...systemSubs, ...customSubs]) {
      if (seen.has(s.slug)) continue;
      seen.add(s.slug);
      const g = s.group || "其他";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({
        slug: s.slug,
        label: s.label,
        icon: getSubIcon(s.slug),
        path: `${getNavPath(cat.slug)}?sub=${s.slug}`,
        is_custom: !!s.is_custom,
      });
    }

    return {
      slug: cat.slug,
      label: cat.label,
      icon: NAV_CATEGORY_ICONS[cat.slug] || "📌",
      path: getNavPath(cat.slug),
      total_subs: seen.size,
      groups: [...groups.entries()].map(([name, items]) => ({ name, items })),
    };
  });
}

module.exports = {
  NAV_PRIMARY,
  PUBLISH_CATEGORIES,
  LEGACY_PUBLISH_MAP,
  SUB_CATEGORIES,
  NAV_SECTION_MAP,
  DEFAULT_HOT_SUBS,
  normalizePublishCategory,
  getSubBySlug,
  getSubsByNav,
  getSubsByPublish,
  getDefaultSubForPublish,
  getNavLabel,
  getPublishLabel,
  getNavPath,
  validateSubForPublish,
  resolveNavSection,
  formatHotSubEntry,
  getPublishFilterSlugs,
  getSubIcon,
  SUB_CATEGORY_ICONS,
  buildFullSitemap,
  NAV_CATEGORY_ICONS,
};
