package publicacionversionada

import "errors"

// Resultado conserva la versión anterior para permitir una reversión explícita.
type Resultado struct {
	Activa   string
	Anterior string
	Rollback string
}

func Publicar(activa, candidata string, verificada bool) (Resultado, error) {
	if !verificada {
		return Resultado{}, errors.New("la candidata no fue verificada")
	}
	if activa == "" || candidata == "" || activa == candidata {
		return Resultado{}, errors.New("las versiones deben ser distintas y explícitas")
	}
	return Resultado{Activa: candidata, Anterior: activa, Rollback: activa}, nil
}
