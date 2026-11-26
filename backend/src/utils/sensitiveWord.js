const { getSetting } = require("./siteSettings");

const DEFAULT_WORDS = [
  "赌博",
  "色情",
  "诈骗",
  "传销",
  "毒品",
  "枪支",
  "反动",
  "暴力",
  "代开发票",
  "刷单",
];

async function loadSensitiveWords() {
  const raw = await getSetting("sensitive_words", "");
  const fromDb = String(raw || "")
    .split(/[,，、;\n\r]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const merged = [...new Set([...DEFAULT_WORDS, ...fromDb])];
  return merged.sort((a, b) => b.length - a.length);
}

/**
 * @param {string|string[]} texts
 * @returns {Promise<{ ok: boolean, words: string[] }>}
 */
async function checkSensitiveWords(texts) {
  const parts = (Array.isArray(texts) ? texts : [texts])
    .map((t) => String(t ?? "").trim())
    .filter(Boolean);
  if (!parts.length) return { ok: true, words: [] };

  const combined = parts.join("\n");
  const words = await loadSensitiveWords();
  const hit = new Set();
  for (const w of words) {
    if (w && combined.includes(w)) hit.add(w);
  }
  const list = [...hit];
  return { ok: list.length === 0, words: list };
}

function formatSensitiveError(words) {
  return `内容包含敏感词：${words.join("、")}，请修改后再提交审核`;
}

module.exports = { checkSensitiveWords, formatSensitiveError, loadSensitiveWords };
