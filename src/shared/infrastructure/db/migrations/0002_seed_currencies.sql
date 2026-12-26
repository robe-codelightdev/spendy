INSERT INTO "public"."currencies" ("code", "symbol", "name", "decimal_digits")
VALUES
	('UYU', 'UY$', 'Uruguayan Peso', 2),
	('USD', 'US$', 'US Dollar', 2)
ON CONFLICT ("code") DO NOTHING;
