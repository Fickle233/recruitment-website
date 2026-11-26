-- =============================================================================
-- 演示数据（可选）：用于本地体验与截图
-- 依赖：先执行 sql/schema.sql
-- 账号：
--   管理员   admin        / 123456
--   企业     chengde_lvyou / 123456  （已认证，可发布岗位）
--   个人     zhang_san    / 123456
-- 说明：所有岗位发布时间都在 30 天内，避免被自动过期任务清理
-- =============================================================================

USE `recruitment_web`;
SET NAMES utf8mb4;

-- 清空旧数据（DELETE 而非 TRUNCATE：TRUNCATE 无法用于被外键引用的父表）
SET FOREIGN_KEY_CHECKS = 0;
DELETE FROM `job_tags`;
DELETE FROM `listing_tags`;
DELETE FROM `job_audits`;
DELETE FROM `listing_audits`;
DELETE FROM `job_images`;
DELETE FROM `listing_images`;
DELETE FROM `homepage_featured_jobs`;
DELETE FROM `homepage_featured_listings`;
DELETE FROM `homepage_hidden_subs`;
DELETE FROM `favorites`;
DELETE FROM `pin_orders`;
DELETE FROM `customer_service_messages`;
DELETE FROM `tags`;
DELETE FROM `jobs`;
DELETE FROM `listings`;
DELETE FROM `companies`;
DELETE FROM `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 用户（密码哈希对应：123456 / 123456）
-- -----------------------------------------------------------------------------
INSERT INTO `users` (`user_id`, `username`, `nickname`, `contact_phone`, `password`, `role`, `create_time`) VALUES
  (1, 'admin',        '平台管理员', NULL,          '$2a$10$JPMaLjMwa1BdY4NPm84NUeHx79/YEf8z6FadSciPsY84AbGo4qwe6', 2, NOW() - INTERVAL 120 DAY),
  (2, 'chengde_lvyou','承德文旅',   '13831400001', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 90 DAY),
  (3, 'cd_steel',     '承钢集团',   '13831400002', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 80 DAY),
  (4, 'cd_lulu',      '承德露露',   '13831400003', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 70 DAY),
  (5, 'cd_cloud',     '云数科技',   '13831400004', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 60 DAY),
  (6, 'cd_zhongyi',   '承德中医馆', '13831400005', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 50 DAY),
  (7, 'cd_baixing',   '百姓大药房', '13831400006', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 1, NOW() - INTERVAL 40 DAY),
  (8, 'zhang_san',    '张先生',     '13903140001', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 3, NOW() - INTERVAL 30 DAY),
  (9, 'li_mei',       '李女士',     '13903140002', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 3, NOW() - INTERVAL 20 DAY),
  (10, 'wang_gong',   '王师傅',     '13903140003', '$2a$10$fr.cE.AP4BOvcL7vdzN61.yuAEskMd3LE4tIUMgyWdj02UJ5AUWAy', 3, NOW() - INTERVAL 10 DAY);

-- -----------------------------------------------------------------------------
-- 企业（全部已认证，便于演示发布链路）
-- -----------------------------------------------------------------------------
INSERT INTO `companies` (`company_id`, `user_id`, `company_name`, `contact_phone`, `address`, `is_auth`, `intro`, `create_time`) VALUES
  (1, 2, '承德避暑山庄文旅集团', '13831400001', '承德市双桥区丽正门大街 18 号', 1,
   '国有文旅集团，负责避暑山庄及周边景区运营、研学接待与酒店管理，现有员工 800 余人。', NOW() - INTERVAL 90 DAY),
  (2, 3, '承德钢铁集团有限责任公司', '13831400002', '承德市双滦区滦河镇工业园区', 1,
   '大型钢铁联合企业，主营精品钢材冶炼与深加工，提供五险一金、免费班车与员工宿舍。', NOW() - INTERVAL 80 DAY),
  (3, 4, '河北承德露露股份有限公司', '13831400003', '承德市高新技术产业开发区露露路 1 号', 1,
   '国内植物蛋白饮料知名品牌，主营杏仁露系列产品，上市公司，员工规模 2000+。', NOW() - INTERVAL 70 DAY),
  (4, 5, '承德云数网络科技有限公司', '13831400004', '承德市双桥区大数据产业园 B 座 5 层', 1,
   '专注本地政务与中小企业数字化，提供 Web 开发、小程序与数据可视化服务，团队 40 人。', NOW() - INTERVAL 60 DAY),
  (5, 6, '承德同仁堂中医馆', '13831400005', '承德市双桥区南营子大街 66 号', 1,
   '集中医诊疗、针灸推拿、中药调剂于一体的连锁中医馆，市医保定点单位。', NOW() - INTERVAL 50 DAY),
  (6, 7, '承德百姓大药房连锁有限公司', '13831400006', '承德市双桥区武烈路 128 号', 1,
   '本地连锁药房，门店 32 家，覆盖双桥、双滦、鹰手营子矿区。', NOW() - INTERVAL 40 DAY);

-- -----------------------------------------------------------------------------
-- 岗位（audit_status=1 已通过）
-- -----------------------------------------------------------------------------
INSERT INTO `jobs`
  (`job_id`, `listing_type`, `publish_category`, `sub_category`, `company_id`, `poster_user_id`,
   `job_name`, `salary`, `hire_count`, `job_address`, `job_status`, `job_detail`, `audit_status`,
   `is_pinned`, `pinned_until`, `create_time`) VALUES
  (1, 1, 'recruitment', 'enterprise_hire', 1, NULL, '景区讲解员', '4k-6k', 6, '承德市双桥区避暑山庄',
   1, '负责避暑山庄、普宁寺等景区的日常讲解与游客接待。要求普通话标准，形象气质佳，有导游证优先；公司提供岗前培训、旺季补贴与免费午餐。', 1, 0, NULL, NOW() - INTERVAL 1 DAY),
  (2, 1, 'recruitment', 'enterprise_hire', 1, NULL, '酒店前台接待', '3.5k-5k', 4, '承德市双桥区山庄东路',
   1, '负责宾客入住退房办理、预订咨询与投诉处理。接受轮班，包食宿，有五险，节假日三倍工资。', 1, 0, NULL, NOW() - INTERVAL 2 DAY),
  (3, 1, 'recruitment', 'enterprise_hire', 2, NULL, '轧钢设备维修工', '6k-9k', 8, '承德市双滦区工业园区',
   1, '负责轧钢产线设备点检、维护与故障处理。需持电工证或焊工证，能适应倒班；五险一金、免费班车、员工宿舍、高温补贴。', 1, 0, NULL, NOW() - INTERVAL 3 DAY),
  (4, 1, 'recruitment', 'enterprise_hire', 3, NULL, '食品质检员', '5k-7k', 3, '承德市高新区露露路',
   1, '负责原料及成品理化、微生物指标检测，编写检验报告。食品、生物相关专业大专以上学历，熟悉 GB 4789 系列标准优先。', 1, 0, NULL, NOW() - INTERVAL 4 DAY),
  (5, 1, 'recruitment', 'enterprise_hire', 4, NULL, '前端开发工程师（Vue3）', '8k-14k', 2, '承德市双桥区大数据产业园',
   1, '负责本地政务平台与小程序前端开发。技术栈 Vue3 + Vite + TypeScript，熟悉工程化与性能优化；双休、弹性工时、项目奖金。', 1, 0, NULL, NOW() - INTERVAL 5 DAY),
  (6, 1, 'recruitment', 'enterprise_hire', 4, NULL, '后端开发工程师（Node.js）', '9k-15k', 2, '承德市双桥区大数据产业园',
   1, '负责 RESTful API 设计与实现，熟悉 Node.js/Express、MySQL、Redis；有高并发或支付对接经验优先。', 1, 0, NULL, NOW() - INTERVAL 6 DAY),
  (7, 1, 'recruitment', 'enterprise_hire', 5, NULL, '针灸推拿医师', '7k-12k', 2, '承德市双桥区南营子大街',
   1, '要求中医学或针灸推拿专业，执业医师资格证，3 年以上临床经验；每周单休，提成另计。', 1, 0, NULL, NOW() - INTERVAL 7 DAY),
  (8, 1, 'recruitment', 'enterprise_hire', 6, NULL, '药店营业员', '3k-4.5k', 5, '承德市双桥区武烈路',
   1, '负责药品销售、陈列与顾客用药咨询。医药相关专业或有药店工作经验优先，接受应届生，提供带薪培训与药师考证补贴。', 1, 0, NULL, NOW() - INTERVAL 8 DAY),
  (9, 1, 'recruitment', 'part_time', 3, NULL, '饮料生产线临时工（旺季）', '180元/天', 20, '承德市高新区露露路',
   1, '杏仁露生产旺季短期用工，负责灌装、装箱与码垛。日结工资，免费工作餐，可连续做 2 个月。', 1, 0, NULL, NOW() - INTERVAL 9 DAY),
  (10, 1, 'recruitment', 'skill_training', 4, NULL, 'Java 全栈就业班招生', '面议', 30, '承德市双桥区大数据产业园',
   1, '4 个月脱产实训，覆盖 Java 基础、SpringBoot、Vue、项目实战，推荐本地企业就业。可申请分期，先就业后付款。', 1, 0, NULL, NOW() - INTERVAL 10 DAY),
  (11, 1, 'recruitment', 'enterprise_hire', 2, NULL, '安全管理专员', '5k-8k', 2, '承德市双滦区工业园区',
   1, '负责安全生产制度落实、隐患排查与应急演练组织。安全工程相关专业，持注册安全工程师证优先，五险一金。', 1, 0, NULL, NOW() - INTERVAL 12 DAY),
  -- 求职信息（个人发布）
  (12, 2, 'recruitment', 'personal_job', NULL, 8, '求职：会计 / 出纳（5 年经验）', '5k-6k', 1, '承德市双桥区',
   1, '女，32 岁，会计学本科，5 年商贸企业全盘账务经验，熟悉用友、金蝶，持初级会计职称。期望双休、五险一金，可即时到岗。', 1, 0, NULL, NOW() - INTERVAL 1 DAY),
  (13, 2, 'recruitment', 'personal_job', NULL, 10, '求职：水电维修 / 家电安装', '面议', 1, '承德市双桥区',
   1, '男，40 岁，20 年水电安装维修经验，持电工进网证，可上门服务，承接家庭、商铺水电改造与热水器、空调安装。', 1, 0, NULL, NOW() - INTERVAL 3 DAY),
  -- 待审核（演示审核队列）
  (14, 1, 'recruitment', 'enterprise_hire', 5, NULL, '中药调剂员', '4k-6k', 2, '承德市双桥区南营子大街',
   0, '负责中药处方调剂、煎药与库存养护。中药学专业，熟悉常用饮片鉴别，可接受应届毕业生。', 0, 0, NULL, NOW() - INTERVAL 6 HOUR);

-- 审核记录（已通过的岗位补一条通过记录）
INSERT INTO `job_audits` (`job_id`, `admin_id`, `audit_result`, `feedback`, `audit_time`)
SELECT `job_id`, 1, 1, NULL, `create_time` + INTERVAL 2 HOUR
FROM `jobs` WHERE `audit_status` = 1;

-- 置顶示例（首页排序会优先展示）
UPDATE `jobs` SET `is_pinned` = 1, `pinned_until` = NOW() + INTERVAL 5 DAY WHERE `job_id` IN (5, 3);

-- -----------------------------------------------------------------------------
-- 本地门户信息
-- -----------------------------------------------------------------------------
INSERT INTO `listings`
  (`listing_id`, `user_id`, `publish_category`, `sub_category`, `nav_section`, `title`, `summary`, `content`,
   `contact_name`, `contact_phone`, `address`, `price`, `audit_status`, `listing_status`, `create_time`) VALUES
  (1, 8, 'convenience', 'house_rent', 'convenience', '双桥区两室一厅整租 拎包入住',
   '85㎡ 南北通透，家电齐全，近实验小学', '房屋位于双桥区新华路小区 5 楼，两室一厅 85 平米，南北通透，采光好。冰箱、洗衣机、空调、热水器齐全，可拎包入住。周边有实验小学、菜市场、公交站，生活便利。押一付三，中介勿扰。',
   '张先生', '13903140001', '承德市双桥区新华路小区', '1500元/月', 1, 1, NOW() - INTERVAL 1 DAY),
  (2, 9, 'convenience', 'cleaning', 'convenience', '专业保洁上门 开荒保洁 深度清洁',
   '持证团队，自带设备，按平米计价', '承接家庭日常保洁、新房开荒、玻璃清洗、油烟机深度清洗。自带专业设备与环保清洁剂，3 人小组 4 小时可完成 100 平米开荒。节假日不加价，可开发票。',
   '李女士', '13903140002', '承德市双桥区全域', '4元/㎡', 1, 1, NOW() - INTERVAL 2 DAY),
  (3, 10, 'convenience', 'appliance_repair', 'convenience', '水电维修 家电安装 24 小时上门',
   '20 年经验师傅，维修不成功不收费', '承接水管漏水、电路跳闸、热水器与空调安装维修、马桶疏通等。市区 30 分钟上门，先报价后维修，修不好不收费。可开收据。',
   '王师傅', '13903140003', '承德市双桥区、双滦区', '面议', 1, 1, NOW() - INTERVAL 3 DAY),
  (4, 8, 'convenience', 'used_tricycle', 'convenience', '九成新电动三轮车转让',
   '2024 年购入，电池健康，带雨棚', '2024 年 3 月购入的电动三轮，60V 铅酸电池，续航约 50 公里，带加装雨棚与后斗。因换车转让，手续齐全，可试骑。',
   '张先生', '13903140001', '承德市双桥区', '3200元', 1, 1, NOW() - INTERVAL 4 DAY),
  (5, 9, 'tourism_food', 'scenic', 'tourism_food', '避暑山庄一日游 含讲解与门票代订',
   '本地持证导游，可拼团可包团', '避暑山庄 + 普宁寺一日游，含持证导游讲解、门票代订、景区内电瓶车。上午 8:30 丽正门集合，全程约 6 小时，可代订周边酒店。',
   '李女士', '13903140002', '承德市双桥区丽正门', '180元/人', 1, 1, NOW() - INTERVAL 5 DAY),
  (6, 10, 'tourism_food', 'local_specialty', 'tourism_food', '承德本地山杏仁 新货上市',
   '当年新采，颗粒饱满，可代加工杏仁露', '围场山区当年新采山杏仁，人工筛选，颗粒饱满无霉变。5 斤起售，市区可送货，也可代客加工成杏仁露原料。',
   '王师傅', '13903140003', '承德市双桥区', '28元/斤', 1, 1, NOW() - INTERVAL 6 DAY),
  (7, 8, 'news', 'local_notice', 'news', '双桥区部分路段 11 月施工绕行提示',
   '涉及新华路、南营子大街，附绕行建议', '因供热管网改造，11 月 5 日至 11 月 25 日新华路（南营子大街至武烈路段）半幅封闭施工。建议绕行武烈路、翠桥路，早晚高峰请提前 15 分钟出行。',
   '张先生', '13903140001', '承德市双桥区', NULL, 1, 1, NOW() - INTERVAL 7 DAY),
  (8, 9, 'entertainment', 'wedding_photo', 'entertainment', '婚礼跟拍 / 航拍 全城可约',
   '双机位 4K 拍摄，7 天出片', '提供婚礼当天双机位跟拍、航拍、化妆间花絮，含 4K 剪辑成片与 200 张精修。市区免出车费，可先看样片再定。',
   '李女士', '13903140002', '承德市双桥区', '2680元/场', 1, 1, NOW() - INTERVAL 8 DAY),
  -- 待审核示例
  (9, 10, 'convenience', 'moving', 'convenience', '小型搬家 面包车拉货',
   '3 公里内 60 元起，可协助搬运', '提供面包车拉货、小型搬家、家具家电搬运服务。市区 3 公里内 60 元起，楼层另计，可协助上下楼搬运，随叫随到。',
   '王师傅', '13903140003', '承德市双桥区', '60元起', 0, 1, NOW() - INTERVAL 5 HOUR);

INSERT INTO `listing_audits` (`listing_id`, `admin_id`, `audit_result`, `feedback`, `audit_time`)
SELECT `listing_id`, 1, 1, NULL, `create_time` + INTERVAL 1 HOUR
FROM `listings` WHERE `audit_status` = 1;

-- -----------------------------------------------------------------------------
-- 标签
-- -----------------------------------------------------------------------------
INSERT INTO `tags` (`tag_id`, `name`, `slug`, `tag_type`, `publish_category`, `audit_status`, `use_count`) VALUES
  (1, '五险一金', 'wuxian-yijin',   1, 'recruitment', 1, 0),
  (2, '包吃住',   'baochizhu',      1, 'recruitment', 1, 0),
  (3, '双休',     'shuangxiu',      1, 'recruitment', 1, 0),
  (4, '急招',     'jizhao',         1, 'recruitment', 1, 0),
  (5, '经验不限', 'jingyan-buxian', 1, 'recruitment', 1, 0),
  (6, '可接受应届生', 'yingsheng',   1, 'recruitment', 1, 0),
  (7, '免费班车', 'mianfei-banche', 1, 'recruitment', 1, 0),
  (8, '本地直招', 'bendi-zhizhao',  2, 'recruitment', 1, 0);

INSERT INTO `job_tags` (`job_id`, `tag_id`) VALUES
  (1, 1), (1, 5), (1, 8), (1, 6),
  (2, 2), (2, 5), (2, 3),
  (3, 1), (3, 7), (3, 2),
  (4, 1), (4, 3), (4, 6),
  (5, 1), (5, 3), (5, 4),
  (6, 1), (6, 3), (6, 4),
  (7, 1), (7, 5),
  (8, 5), (8, 6), (8, 8),
  (9, 4), (9, 2),
  (10, 6), (10, 4),
  (11, 1), (11, 7),
  (12, 3), (12, 1), (12, 8),
  (13, 8), (13, 5),
  (14, 1), (14, 5);

UPDATE `tags` t SET `use_count` = (SELECT COUNT(*) FROM `job_tags` jt WHERE jt.`tag_id` = t.`tag_id`);

-- -----------------------------------------------------------------------------
-- 首页运营位（精选岗位）
-- -----------------------------------------------------------------------------
INSERT INTO `homepage_featured_jobs` (`job_id`, `sort_order`) VALUES (5, 1), (1, 2), (3, 3), (6, 4);
INSERT INTO `homepage_featured_listings` (`listing_id`, `sort_order`) VALUES (1, 1), (2, 2), (5, 3);

-- -----------------------------------------------------------------------------
-- 客服留言示例
-- -----------------------------------------------------------------------------
INSERT INTO `customer_service_messages` (`user_id`, `user_role`, `content`, `status`, `create_time`) VALUES
  (8, 3, '发布的求职信息一直显示待审核，请问多久能通过？', 0, NOW() - INTERVAL 4 HOUR),
  (3, 1, '希望增加岗位浏览量统计功能。', 1, NOW() - INTERVAL 2 DAY);
