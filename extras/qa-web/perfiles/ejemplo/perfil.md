# Perfil ejemplo: plantilla

Copia esta carpeta como `perfiles/<tu-sitio>/` y completa solo lo que tu sitio tenga distinto del `SKILL.md` general. Donde este archivo y el general digan cosas distintas, manda este.

## Cuándo aplica

La página está dentro de `<carpeta-del-sitio>/`, o el argumento empieza con `<sitio>`, o el usuario nombra `<sitio>` o alguna de sus páginas.

## Rutas

Proyecto `<ruta>`, carpeta publicada `<ruta>`, documentación o handoffs `<ruta>`, scripts que generan los datos `<ruta>`.

## 0. Preparar

- Qué leer antes de empezar (README, handoff más reciente).
- Si tienes un script de chequeos propio, cómo se corre (puede importar las funciones de `scripts/check_web.py`).

## 1. Datos

Por cada página con datos: la fuente (Excel, base, API), las 3 a 5 cifras clave a recalcular, y las reglas de negocio o exclusiones a revisar.

## 2. Página

Cómo se abre (servidor, puerto), qué anchos importan y si debe verse en teléfono.

## 3. Marca

Colores (con su uso: fondo oscuro, links, gráficos), tipografías, logo, encabezado y navegación común.

## 4. Seguridad y privacidad

Qué campos sensibles sí están permitidos, si el sitio puede cargar recursos externos (`--external fail` si no), y qué carpetas nunca deben publicarse.

## Informe

Dónde guardarlo y con qué nombre.
