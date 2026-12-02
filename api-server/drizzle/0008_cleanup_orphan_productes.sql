DELETE FROM "productes" AS p
WHERE p."geometria_principal_id" IS NOT NULL
	AND NOT EXISTS (
		SELECT 1 FROM "elements" AS e
		WHERE e."id" = p."geometria_principal_id"
	);
