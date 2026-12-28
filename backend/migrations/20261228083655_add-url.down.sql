-- Add down migration script here
ALTER TABLE ema
    DROP CONSTRAINT ema_content_check;

ALTER TABLE ema
    ADD CONSTRAINT ema_content_check
    CHECK (char_length(content) <= 50);

ALTER TABLE ema
    DROP COLUMN bestbuy_url,
    DROP COLUMN bestbuy_description;
