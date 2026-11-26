const { getPublishLabel } = require("../config/categories");
const { getSubLabel } = require("./customSubCategoryService");

async function attachCategoryLabels(row) {
  if (!row || typeof row !== "object") return row;
  return {
    ...row,
    publish_category_label: getPublishLabel(row.publish_category),
    sub_category_label: row.sub_category ? await getSubLabel(row.sub_category) : "",
  };
}

async function attachCategoryLabelsList(list) {
  return Promise.all((list || []).map((row) => attachCategoryLabels(row)));
}

module.exports = { attachCategoryLabels, attachCategoryLabelsList };
