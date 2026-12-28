-- Add up migration script here
ALTER TABLE ema
    ADD COLUMN bestbuy_url TEXT NOT NULL DEFAULT '' CHECK (char_length(bestbuy_url) <= 2048),           -- リンクURL
    ADD COLUMN bestbuy_description TEXT NOT NULL DEFAULT '' CHECK (char_length(bestbuy_description) <= 140);  -- 説明

ALTER TABLE ema
	DROP CONSTRAINT ema_content_check;

ALTER TABLE ema
	ADD CONSTRAINT ema_content_check
	CHECK (char_length(content) <= 100);