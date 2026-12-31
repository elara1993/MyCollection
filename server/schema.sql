-- 收藏管理系统 · 数据库初始化脚本
-- 在 MySQL 客户端中执行：source schema.sql
-- 或 mysql -u root -p -e "source /path/to/schema.sql"

CREATE DATABASE IF NOT EXISTS favorites
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE favorites;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(64)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 分类表（每个用户独立）
CREATE TABLE IF NOT EXISTS categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  name       VARCHAR(64)  NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_category (user_id, name),
  CONSTRAINT fk_cat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 收藏条目表
CREATE TABLE IF NOT EXISTS items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT          NOT NULL,
  title      VARCHAR(255) NOT NULL,
  author     VARCHAR(128) NULL,
  rating     DECIMAL(3, 1) NULL,           -- 0 ~ 5，一位小数
  status     ENUM('want','in_progress','done') NOT NULL DEFAULT 'want',
  date       DATE          NULL,            -- 阅读/观影日期
  note       TEXT          NULL,
  cover_url  VARCHAR(512) NULL,
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                             ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_item_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- 索引：按用户 + 分类查询
CREATE INDEX idx_items_cat ON items (category_id);

-- 初始化默认分类（电影 / 书籍 / 音乐 / 游戏）
-- 注意：这里用子查询填充 user_id 为所有已有用户，
-- 新注册用户后如需默认分类，可手动插入或扩展后端。
-- INSERT INTO categories (user_id, name)
-- SELECT u.id, c.name FROM users u
-- CROSS JOIN (SELECT '电影' AS name UNION SELECT '书籍' UNION SELECT '音乐' UNION SELECT '游戏') c
-- WHERE NOT EXISTS (
--   SELECT 1 FROM categories ex WHERE ex.user_id = u.id AND ex.name = c.name
-- );
