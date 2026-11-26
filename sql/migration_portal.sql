-- =============================================================================
-- 承德本地门户扩展迁移（MySQL 8.0 兼容，可重复执行）
-- 用法: mysql -u root -p recruitment_web < migration_portal.sql
--
-- 说明:
-- 1. 在已有 recruitment_web 库上执行，不删除原有表与数据
-- 2. ALTER 通过存储过程判断列是否存在，重复执行不会报错
-- 3. CREATE TABLE IF NOT EXISTS 可重复执行
-- 4. users.role = 3 表示个人用户（代码常量，无需改表结构）
-- =============================================================================

USE recruitment_web;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 辅助过程：列不存在时才 ADD COLUMN（MySQL 8 不支持 ADD COLUMN IF NOT EXISTS）
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS portal_add_column;

DELIMITER $$

CREATE PROCEDURE portal_add_column(
  IN p_table VARCHAR(64),
  IN p_column VARCHAR(64),
  IN p_definition TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND COLUMN_NAME = p_column
  ) THEN
    SET @sql = CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN `', p_column, '` ', p_definition);
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$

DELIMITER ;

-- -----------------------------------------------------------------------------
-- 一、扩展 users 表
-- -----------------------------------------------------------------------------
CALL portal_add_column('users', 'nickname', "VARCHAR(50) DEFAULT NULL COMMENT '昵称/显示名' AFTER username");
CALL portal_add_column('users', 'contact_phone', "VARCHAR(20) DEFAULT NULL COMMENT '个人联系电话' AFTER nickname");

-- -----------------------------------------------------------------------------
-- 二、扩展 jobs 表
-- -----------------------------------------------------------------------------
CALL portal_add_column('jobs', 'listing_type', "TINYINT NOT NULL DEFAULT 1 COMMENT '1=招聘 2=求职' AFTER job_id");
CALL portal_add_column('jobs', 'publish_category', "VARCHAR(50) NOT NULL DEFAULT 'workplace' COMMENT '7大发布大类 slug' AFTER listing_type");
CALL portal_add_column('jobs', 'sub_category', "VARCHAR(80) NOT NULL DEFAULT 'enterprise_hire' COMMENT '后台细分类 slug' AFTER publish_category");
CALL portal_add_column('jobs', 'poster_user_id', "INT DEFAULT NULL COMMENT '求职发布者 user_id' AFTER company_id");

ALTER TABLE jobs
  MODIFY COLUMN company_id INT NULL COMMENT '关联企业ID，求职类可为空';

DROP PROCEDURE IF EXISTS portal_add_column;

-- -----------------------------------------------------------------------------
-- 三、新建门户业务表
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS listings (
  listing_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  publish_category VARCHAR(50) NOT NULL COMMENT '7大发布大类',
  sub_category VARCHAR(80) NOT NULL COMMENT '后台细分类 slug',
  nav_section VARCHAR(50) DEFAULT NULL COMMENT '所属一级导航',
  title VARCHAR(100) NOT NULL,
  summary VARCHAR(255) DEFAULT NULL,
  content TEXT,
  contact_name VARCHAR(50) DEFAULT NULL,
  contact_phone VARCHAR(20) NOT NULL,
  address VARCHAR(255) DEFAULT NULL,
  price VARCHAR(50) DEFAULT NULL,
  audit_status TINYINT NOT NULL DEFAULT 0 COMMENT '0待审 1通过 2拒绝',
  listing_status TINYINT NOT NULL DEFAULT 1 COMMENT '1展示中 2已下架',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (listing_id),
  KEY idx_user (user_id),
  KEY idx_cat (publish_category, sub_category),
  KEY idx_nav (nav_section),
  KEY idx_audit (audit_status, listing_status),
  CONSTRAINT listings_ibfk_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户通用信息';

CREATE TABLE IF NOT EXISTS listing_images (
  image_id INT NOT NULL AUTO_INCREMENT,
  listing_id INT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  sort INT DEFAULT 1,
  PRIMARY KEY (image_id),
  KEY idx_listing_id (listing_id),
  CONSTRAINT listing_images_ibfk FOREIGN KEY (listing_id) REFERENCES listings (listing_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息配图';

CREATE TABLE IF NOT EXISTS listing_audits (
  audit_id INT NOT NULL AUTO_INCREMENT,
  listing_id INT NOT NULL,
  admin_id INT NOT NULL,
  audit_result TINYINT NOT NULL COMMENT '1通过 2拒绝',
  feedback TEXT,
  audit_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (audit_id),
  UNIQUE KEY uk_listing_id (listing_id),
  KEY idx_admin_id (admin_id),
  CONSTRAINT listing_audits_ibfk_listing FOREIGN KEY (listing_id) REFERENCES listings (listing_id) ON DELETE CASCADE,
  CONSTRAINT listing_audits_ibfk_admin FOREIGN KEY (admin_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息审核';

CREATE TABLE IF NOT EXISTS tags (
  tag_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(20) NOT NULL,
  slug VARCHAR(40) DEFAULT NULL,
  tag_type TINYINT NOT NULL DEFAULT 1 COMMENT '1系统 2自定义',
  publish_category VARCHAR(50) DEFAULT NULL,
  sub_category VARCHAR(80) DEFAULT NULL,
  audit_status TINYINT NOT NULL DEFAULT 1 COMMENT '自定义标签:0待审 1通过 2拒绝',
  use_count INT NOT NULL DEFAULT 0,
  created_by INT DEFAULT NULL,
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tag_id),
  UNIQUE KEY uk_name_type (name, tag_type),
  KEY idx_cat (publish_category, sub_category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='标签库';

CREATE TABLE IF NOT EXISTS job_tags (
  job_id INT NOT NULL,
  tag_id INT NOT NULL,
  PRIMARY KEY (job_id, tag_id),
  CONSTRAINT job_tags_ibfk_job FOREIGN KEY (job_id) REFERENCES jobs (job_id) ON DELETE CASCADE,
  CONSTRAINT job_tags_ibfk_tag FOREIGN KEY (tag_id) REFERENCES tags (tag_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位标签关联';

CREATE TABLE IF NOT EXISTS listing_tags (
  listing_id INT NOT NULL,
  tag_id INT NOT NULL,
  PRIMARY KEY (listing_id, tag_id),
  CONSTRAINT listing_tags_ibfk_listing FOREIGN KEY (listing_id) REFERENCES listings (listing_id) ON DELETE CASCADE,
  CONSTRAINT listing_tags_ibfk_tag FOREIGN KEY (tag_id) REFERENCES tags (tag_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门户信息标签关联';

CREATE TABLE IF NOT EXISTS favorites (
  favorite_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  target_type VARCHAR(20) NOT NULL COMMENT 'job或listing',
  target_id INT NOT NULL,
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (favorite_id),
  UNIQUE KEY uk_user_target (user_id, target_type, target_id),
  CONSTRAINT favorites_ibfk_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户收藏';

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(64) NOT NULL,
  setting_value TEXT,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='站点配置';

CREATE TABLE IF NOT EXISTS customer_service_messages (
  message_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  user_role TINYINT NOT NULL COMMENT '发送时用户角色',
  content VARCHAR(100) NOT NULL COMMENT '留言内容，最多100字',
  status TINYINT NOT NULL DEFAULT 0 COMMENT '0未处理 1已处理',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  KEY idx_user (user_id),
  KEY idx_status (status),
  KEY idx_create_time (create_time),
  CONSTRAINT cs_messages_ibfk_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户客服留言';

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 四、初始化站点配置
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('custom_tags_enabled', '1'),
  ('site_name', '承德本地门户'),
  ('customer_service_phone', '400-000-0000'),
  ('customer_service_wechat', 'chengde_portal'),
  ('customer_service_note', '工作时间 9:00-18:00，欢迎咨询推广合作与信息申诉');
