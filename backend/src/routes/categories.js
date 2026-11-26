const express = require("express");
const {
  NAV_PRIMARY,
  PUBLISH_CATEGORIES,
  SUB_CATEGORIES,
  getSubsByNav,
  getSubsByPublish,
  getSubIcon,
  normalizePublishCategory,
  buildFullSitemap,
} = require("../config/categories");
const { getCustomerService } = require("../utils/siteSettings");
const { getHotSubCategories } = require("../utils/hotCategories");
const { fetchApprovedCustomSubs } = require("../utils/customSubCategoryService");
const { getHiddenSubSlugs, filterSitemapTree } = require("../utils/homepageService");

const router = express.Router();

router.get("/nav", (_req, res) => {
  const nav = NAV_PRIMARY.map((n) => ({
    ...n,
    children: getSubsByNav(n.slug === "home" ? "recruitment" : n.slug).map((c) => ({
      slug: c.slug,
      label: c.label,
      group: c.group,
    })),
  }));
  return res.json({ nav });
});

router.get("/publish-categories", async (_req, res) => {
  try {
    const list = await Promise.all(
      PUBLISH_CATEGORIES.map(async (p) => {
        const custom = await fetchApprovedCustomSubs(p.slug);
        return {
          ...p,
          sub_categories: [
            ...getSubsByPublish(p.slug).map((s) => ({
              slug: s.slug,
              label: s.label,
              group: s.group,
              nav: s.nav,
              is_custom: false,
            })),
            ...custom,
          ],
        };
      })
    );
    return res.json({ list });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/quick-entries", async (_req, res) => {
  try {
    const { pool } = require("../config/db");
    const list = await getHotSubCategories(pool, 8);
    return res.json({ list });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/sub-categories", async (req, res) => {
  const { nav, publish } = req.query;
  try {
    let list = SUB_CATEGORIES;
    if (nav) list = list.filter((s) => s.nav === nav);
    if (publish) list = list.filter((s) => s.publish === normalizePublishCategory(publish));
    const custom = publish
      ? await fetchApprovedCustomSubs(publish)
      : nav
        ? await fetchApprovedCustomSubs(nav)
        : [];
    const merged = [
      ...list.map((s) => ({ ...s, icon: getSubIcon(s.slug), is_custom: false })),
      ...custom.map((c) => ({ ...c, icon: getSubIcon(c.slug) })),
    ];
    return res.json({ list: merged });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/customer-service", async (_req, res) => {
  try {
    const cs = await getCustomerService();
    return res.json(cs);
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** 首页全功能导航（一级 + 分组二级） */
router.get("/sitemap", async (_req, res) => {
  try {
    const customSubsByPublish = {};
    for (const p of PUBLISH_CATEGORIES) {
      customSubsByPublish[p.slug] = await fetchApprovedCustomSubs(p.slug);
    }
    const hidden = new Set(await getHiddenSubSlugs());
    const tree = filterSitemapTree(buildFullSitemap(customSubsByPublish), hidden);
    const total_subs = tree.reduce((n, c) => n + c.total_subs, 0);
    return res.json({ tree, total_subs });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

module.exports = router;
