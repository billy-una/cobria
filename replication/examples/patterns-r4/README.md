# Referencia ejecutable de patrones COBRIA R4

Este directorio contiene la implementación pedagógica y neutral de los treinta patrones
publicados por COBRIA. TypeScript es la referencia completa: cada patrón tiene un caso
conforme y otro adverso. Los ejemplos seleccionados en Python, Java y Go solo se
publican cuando cuentan con una prueba ejecutable en este mismo directorio.

Los fragmentos del libro y del sitio se extraen de estas fuentes. No se mantienen copias
escritas a mano. La referencia demuestra contratos en memoria; no sustituye los
adaptadores NoSQL ni afirma rendimiento de producción.

```sh
npm test
python3 -m unittest discover -s multilang/python -p 'test_*.py'
javac -d /tmp/cobria-r4-java multilang/java/ProcesamientoIdempotente.java
java -cp /tmp/cobria-r4-java ProcesamientoIdempotente
go test ./multilang/go/...
```
