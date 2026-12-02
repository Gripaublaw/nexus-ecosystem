DO $$
DECLARE
	producte RECORD;
	element_id integer;
	wkt text;
BEGIN
	FOR producte IN
		SELECT id, nom, geometries
		FROM productes
		WHERE geometria_principal_id IS NULL
			AND jsonb_array_length(geometries) > 0
	LOOP
		wkt := producte.geometries->>0;
		CONTINUE WHEN wkt IS NULL OR btrim(wkt) = '';

		INSERT INTO elements (nom, geometria, categoria)
		VALUES (producte.nom, ST_GeomFromText(wkt, 4326), 'producte')
		RETURNING id INTO element_id;

		UPDATE productes
		SET geometria_principal_id = element_id
		WHERE id = producte.id;
	END LOOP;
END $$;
