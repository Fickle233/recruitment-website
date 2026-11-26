-- =============================================================================
-- recruitment_website 数据库结构（MySQL 8.0+）
-- -----------------------------------------------------------------------------
-- 用法：
--   mysql -u root -p < sql/schema.sql
--   mysql -u root -p < sql/seed_demo.sql     -- 可选：演示数据
--
-- 设计说明：
--   1. 全库 utf8mb4 / utf8mb4_0900_ai_ci，支持 emoji 与中文排序
--   2. 招聘（jobs）与本地信息（listings）双业务线共用 users / tags / favorites
--   3. users.role：1=企业 2=管理员 3=个人
--   4. 外键统一 ON DELETE CASCADE，避免脏数据残留
--   5. 所有审核状态：0=待审核 1=通过 2=拒绝
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `recruitment_web`
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

USE `recruitment_web`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 一、账号与企业
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `user_id`       INT NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(50)  NOT NULL                COMMENT '登录账号',
  `nickname`      VARCHAR(50)  DEFAULT NULL            COMMENT '昵称/显示名',
  `contact_phone` VARCHAR(20)  DEFAULT NULL            COMMENT '个人联系电话',
  `password`      VARCHAR(255) NOT NULL                COMMENT 'bcrypt 加密后的密码',
  `role`          TINYINT      NOT NULL DEFAULT 1      COMMENT '1=企业 2=管理员 3=个人',
  `create_time`   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_username` (`username`),
  KEY `idx_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户表（企业/管理员/个人）';

DROP TABLE IF EXISTS `companies`;
CREATE TABLE `companies` (
  `company_id`    INT NOT NULL AUTO_INCREMENT,
  `user_id`       INT NOT NULL                         COMMENT '关联登录账号',
  `company_name`  VARCHAR(100) NOT NULL                COMMENT '企业名称',
  `contact_phone` VARCHAR(20)  NOT NULL                COMMENT '联系电话',
  `address`       VARCHAR(255) DEFAULT NULL            COMMENT '办公/工作地点',
  `is_auth`       TINYINT      DEFAULT 0               COMMENT '认证状态：0=未认证 1=已认证',
  `intro`         TEXT                                 COMMENT '企业简介',
  `create_time`   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`company_id`),
  UNIQUE KEY `uk_user_id` (`user_id`),
  KEY `idx_auth` (`is_auth`),
  CONSTRAINT `fk_companies_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='企业信息表';

-- -----------------------------------------------------------------------------
-- 二、招聘业务
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS `jobs`;
CREATE TABLE `jobs` (
  `job_id`              INT NOT NULL AUTO_INCREMENT,
  `listing_type`        TINYINT      NOT NULL DEFAULT 1                  COMMENT '1=招聘 2=求职',
  `publish_category`    VARCHAR(50)  NOT NULL DEFAULT 'recruitment'      COMMENT '一级发布分类 slug',
  `sub_category`        VARCHAR(80)  NOT NULL DEFAULT 'enterprise_hire'  COMMENT '二级分类 slug',
  `company_id`          INT          DEFAULT NULL                        COMMENT '关联企业（求职类可为空）',
  `poster_user_id`      INT          DEFAULT NULL                        COMMENT '求职发布者 user_id',
  `job_name`            VARCHAR(100) NOT NULL                            COMMENT '岗位/求职标题',
  `salary`              VARCHAR(50)  DEFAULT NULL                        COMMENT '薪资，如 8k-12k',
  `hire_count`          INT          NOT NULL DEFAULT 1                  COMMENT '招聘名额',
  `job_address`         VARCHAR(255) DEFAULT NULL                        COMMENT '工作地点',
  `job_status`          TINYINT      DEFAULT 1                           COMMENT '招聘状态：1=招聘中 2=招聘结束',
  `job_detail`          TEXT                                             COMMENT '岗位详情',
  `audit_status`        TINYINT      DEFAULT 0                           COMMENT '0=待审核 1=通过 2=拒绝',
  `is_pinned`           TINYINT      NOT NULL DEFAULT 0                  COMMENT '是否置顶',
  `pinned_until`        DATETIME     DEFAULT NULL                        COMMENT '置顶到期时间',
  `publish_fingerprint` CHAR(64)     DEFAULT NULL                        COMMENT '防重复发布指纹',
  `create_time`         DATETIME     DEFAULT CURRENT_TIMESTAMP           COMMENT '发布时间',
  PRIMARY KEY (`job_id`),
  KEY `idx_company` (`company_id`),
  KEY `idx_poster` (`poster_user_id`),
  KEY `idx_public_list` (`audit_status`, `job_status`, `listing_type`, `create_time`),
  KEY `idx_sub_category` (`sub_category`),
  KEY `idx_pin` (`is_pinned`, `pinned_until`),
  CONSTRAINT `fk_jobs_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_jobs_poster`  FOREIGN KEY (`poster_user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位/求职信息表';

DROP TABLE IF EXISTS `job_images`;
CREATE TABLE `job_images` (
  `image_id`  INT NOT NULL AUTO_INCREMENT,
  `job_id`    INT NOT NULL,
  `image_url` VARCHAR(255) NOT NULL COMMENT '相对路径，如 /uploads/xxx.jpg',
  `sort`      INT DEFAULT 1,
  PRIMARY KEY (`image_id`),
  KEY `idx_job` (`job_id`),
  CONSTRAINT `fk_job_images_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`job_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位配图（每岗最多 3 张）';

DROP TABLE IF EXISTS `job_audits`;
CREATE TABLE `job_audits` (
  `audit_id`     INT NOT NULL AUTO_INCREMENT,
  `job_id`       INT NOT NULL,
  `admin_id`     INT NOT NULL,
  `audit_result` TINYINT NOT NULL           COMMENT '1=通过 2=拒绝',
  `feedback`     TEXT                       COMMENT '拒绝原因',
  `audit_time`   DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  UNIQUE KEY `uk_job` (`job_id`),
  KEY `idx_admin` (`admin_id`),
  CONSTRAINT `fk_job_audits_job`   FOREIGN KEY (`job_id`) REFERENCES `jobs` (`job_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_job_audits_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位审核记录（一岗一条，重复审核覆盖）';

-- -----------------------------------------------------------------------------
-- 三、本地门户信息业务（二手/服务/资讯等）
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS `listings`;
CREATE TABLE `listings` (
  `listing_id`          INT NOT NULL AUTO_INCREMENT,
  `user_id`             INT NOT NULL                        COMMENT '发布者',
  `publish_category`    VARCHAR(50) NOT NULL                COMMENT '一级发布分类 slug',
  `sub_category`        VARCHAR(80) NOT NULL                COMMENT '二级分类 slug',
  `nav_section`         VARCHAR(50) DEFAULT NULL            COMMENT '所属一级导航',
  `title`               VARCHAR(100) NOT NULL,
  `summary`             VARCHAR(255) DEFAULT NULL,
  `content`             TEXT,
  `contact_name`        VARCHAR(50)  DEFAULT NULL,
  `contact_phone`       VARCHAR(20)  NOT NULL,
  `address`             VARCHAR(255) DEFAULT NULL,
  `price`               VARCHAR(50)  DEFAULT NULL           COMMENT '价格/面议',
  `audit_status`        TINYINT NOT NULL DEFAULT 0          COMMENT '0=待审核 1=通过 2=拒绝',
  `listing_status`      TINYINT NOT NULL DEFAULT 1          COMMENT '1=展示中 2=已下架',
  `publish_fingerprint` CHAR(64) DEFAULT NULL               COMMENT '防重复发布指纹',
  `create_time`         DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`listing_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_cat` (`publish_category`, `sub_category`),
  KEY `idx_nav` (`nav_section`),
  KEY `idx_public_list` (`audit_status`, `listing_status`, `create_time`),
  CONSTRAINT `fk_listings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户通用信息表';

DROP TABLE IF EXISTS `listing_images`;
CREATE TABLE `listing_images` (
  `image_id`   INT NOT NULL AUTO_INCREMENT,
  `listing_id` INT NOT NULL,
  `image_url`  VARCHAR(255) NOT NULL,
  `sort`       INT DEFAULT 1,
  PRIMARY KEY (`image_id`),
  KEY `idx_listing` (`listing_id`),
  CONSTRAINT `fk_listing_images` FOREIGN KEY (`listing_id`) REFERENCES `listings` (`listing_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息配图';

DROP TABLE IF EXISTS `listing_audits`;
CREATE TABLE `listing_audits` (
  `audit_id`     INT NOT NULL AUTO_INCREMENT,
  `listing_id`   INT NOT NULL,
  `admin_id`     INT NOT NULL,
  `audit_result` TINYINT NOT NULL,
  `feedback`     TEXT,
  `audit_time`   DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  UNIQUE KEY `uk_listing` (`listing_id`),
  KEY `idx_admin` (`admin_id`),
  CONSTRAINT `fk_listing_audits_listing` FOREIGN KEY (`listing_id`) REFERENCES `listings` (`listing_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_listing_audits_admin`   FOREIGN KEY (`admin_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息审核记录';

-- -----------------------------------------------------------------------------
-- 四、标签 / 收藏 / 置顶 / 站点配置
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS `tags`;
CREATE TABLE `tags` (
  `tag_id`           INT NOT NULL AUTO_INCREMENT,
  `name`             VARCHAR(20) NOT NULL,
  `slug`             VARCHAR(40) DEFAULT NULL,
  `tag_type`         TINYINT NOT NULL DEFAULT 1        COMMENT '1=系统标签 2=自定义标签',
  `publish_category` VARCHAR(50) DEFAULT NULL,
  `sub_category`     VARCHAR(80) DEFAULT NULL,
  `audit_status`     TINYINT NOT NULL DEFAULT 1        COMMENT '自定义标签：0=待审 1=通过 2=拒绝',
  `use_count`        INT NOT NULL DEFAULT 0,
  `created_by`       INT DEFAULT NULL,
  `create_time`      DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`tag_id`),
  UNIQUE KEY `uk_name_type` (`name`, `tag_type`),
  KEY `idx_cat` (`publish_category`, `sub_category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='标签库';

DROP TABLE IF EXISTS `job_tags`;
CREATE TABLE `job_tags` (
  `job_id` INT NOT NULL,
  `tag_id` INT NOT NULL,
  PRIMARY KEY (`job_id`, `tag_id`),
  CONSTRAINT `fk_job_tags_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`job_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_job_tags_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`tag_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位标签关联';

DROP TABLE IF EXISTS `listing_tags`;
CREATE TABLE `listing_tags` (
  `listing_id` INT NOT NULL,
  `tag_id`     INT NOT NULL,
  PRIMARY KEY (`listing_id`, `tag_id`),
  CONSTRAINT `fk_listing_tags_listing` FOREIGN KEY (`listing_id`) REFERENCES `listings` (`listing_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_listing_tags_tag`     FOREIGN KEY (`tag_id`) REFERENCES `tags` (`tag_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息标签关联';

DROP TABLE IF EXISTS `favorites`;
CREATE TABLE `favorites` (
  `favorite_id` INT NOT NULL AUTO_INCREMENT,
  `user_id`     INT NOT NULL,
  `target_type` VARCHAR(20) NOT NULL COMMENT 'job 或 listing',
  `target_id`   INT NOT NULL,
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`favorite_id`),
  UNIQUE KEY `uk_user_target` (`user_id`, `target_type`, `target_id`),
  CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户收藏';

DROP TABLE IF EXISTS `pin_orders`;
CREATE TABLE `pin_orders` (
  `order_id`    INT NOT NULL AUTO_INCREMENT,
  `job_id`      INT NOT NULL,
  `company_id`  INT NOT NULL,
  `amount_yuan` DECIMAL(10,2) NOT NULL DEFAULT 29.90,
  `status`      TINYINT NOT NULL DEFAULT 0          COMMENT '0=待支付 1=已支付',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `paid_time`   DATETIME DEFAULT NULL,
  PRIMARY KEY (`order_id`),
  KEY `idx_job` (`job_id`),
  KEY `idx_company` (`company_id`),
  CONSTRAINT `fk_pin_orders_job`     FOREIGN KEY (`job_id`) REFERENCES `jobs` (`job_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pin_orders_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位置顶付费订单';

DROP TABLE IF EXISTS `site_settings`;
CREATE TABLE `site_settings` (
  `setting_key`   VARCHAR(64) NOT NULL,
  `setting_value` TEXT,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='站点配置（键值对）';

DROP TABLE IF EXISTS `customer_service_messages`;
CREATE TABLE `customer_service_messages` (
  `message_id`  INT NOT NULL AUTO_INCREMENT,
  `user_id`     INT NOT NULL,
  `user_role`   TINYINT NOT NULL          COMMENT '发送时用户角色',
  `content`     VARCHAR(100) NOT NULL,
  `status`      TINYINT NOT NULL DEFAULT 0 COMMENT '0=未处理 1=已处理',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`message_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_create_time` (`create_time`),
  CONSTRAINT `fk_cs_messages_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户客服留言';

-- -----------------------------------------------------------------------------
-- 五、首页运营位
-- -----------------------------------------------------------------------------

DROP TABLE IF EXISTS `homepage_hidden_subs`;
CREATE TABLE `homepage_hidden_subs` (
  `sub_slug` VARCHAR(80) NOT NULL,
  PRIMARY KEY (`sub_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页需隐藏的二级分类';

DROP TABLE IF EXISTS `homepage_featured_jobs`;
CREATE TABLE `homepage_featured_jobs` (
  `slot_id`    INT NOT NULL AUTO_INCREMENT,
  `job_id`     INT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`slot_id`),
  UNIQUE KEY `uk_job` (`job_id`),
  CONSTRAINT `fk_featured_jobs` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`job_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页精选招聘（人工排序）';

DROP TABLE IF EXISTS `homepage_featured_listings`;
CREATE TABLE `homepage_featured_listings` (
  `slot_id`    INT NOT NULL AUTO_INCREMENT,
  `listing_id` INT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`slot_id`),
  UNIQUE KEY `uk_listing` (`listing_id`),
  CONSTRAINT `fk_featured_listings` FOREIGN KEY (`listing_id`) REFERENCES `listings` (`listing_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页精选信息（人工排序）';

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 六、站点默认配置
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO `site_settings` (`setting_key`, `setting_value`) VALUES
  ('site_name', '承德本地门户'),
  ('custom_tags_enabled', '1'),
  ('customer_service_phone', '400-000-0000'),
  ('customer_service_wechat', 'chengde_portal'),
  ('customer_service_note', '工作时间 9:00-18:00，欢迎咨询推广合作与信息申诉'),
  ('sensitive_words', ''),
  ('publish_rate_limit_count', '3'),
  ('publish_rate_limit_minutes', '10'),
  ('publish_duplicate_window_hours', '168'),
  ('pin_price_yuan', '29.9'),
  ('pin_duration_days', '7'),
  ('pin_payment_qr_url', '');
