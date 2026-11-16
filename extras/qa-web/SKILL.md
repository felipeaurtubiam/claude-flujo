---
name: qa-web
model: opus
effort: high
description: >-
  QA de una página o dashboard web: que las cifras cuadren con su fuente, que la página funcione en el
  navegador integrado (pestañas, filtros, controles que saltan, huecos entre tarjetas, consola, anchos),
  que respete la marca o el sistema de diseño del sitio, que no filtre datos sensibles y qué código sobra.
  Entrega un informe con hallazgos ordenados por gravedad, sin corregir nada salvo que se pida. Admite
  perfiles por sitio (perfiles/<sitio>/perfil.md) con rutas, marca y fuentes propias. Úsala siempre que
  el usuario pida revisar, probar, validar, hacer QA o "dar el visto bueno" a una página, dashboard o
  landing, antes de publicar una herramienta nueva o un cambio, cuando diga que una cifra "no cuadra" o
  "se ve rara", o después de cambiar el generador de datos o el HTML de una página, aunque no diga "QA".
argument-hint: "[ruta o URL de la página]"
---

# QA de páginas web

Un error de cifra pesa más que uno visual, y uno de privacidad (datos personales en el payload o en la página) pesa más que los dos. Revisa en ese orden de importancia y reporta todo, pero no arregles nada sin que el usuario lo pida: el QA tiene que poder leerse como un informe independiente del cambio.

## 0. Preparar

1. **Qué página.** Si el usuario no lo dice y acabas de cambiar algo, revisa esa. Puede ser una carpeta, un `index.html`, un servidor local o una URL.
2. **Perfil.** Mira qué hay en `perfiles/`. Si un perfil calza con la página (por su carpeta, el argumento o el sitio que nombra el usuario; cada `perfil.md` dice cuándo aplica), léelo antes de seguir: agrega y reemplaza reglas de cada fase. Si no hay perfil, usa solo este archivo. `perfiles/ejemplo/perfil.md` es la plantilla para crear uno.
3. **Contexto del proyecto.** Busca un README, handoff o documento de diseño del proyecto y léelo: suele decir de dónde salen los datos, qué reglas aplican y cuál es la marca.
4. **Chequeos automáticos** (recursos externos, `innerHTML` sin escapar, datos sensibles y texto dañado en los payloads, código que sobra):
   ```bash
   python "<skill>/scripts/check_web.py" "<carpeta de la página o archivo .html>"
   ```
   `--extra <archivo>` revisa un payload o JSON aparte. `--external fail` cuando el sitio no debe cargar nada de CDN. Un perfil puede traer su propio script que reemplaza a este.

## 1. Datos: que las cifras cuadren con la fuente

Solo si hay una fuente con la que comparar: la define el perfil, el README del proyecto o el usuario. Si no hay, marca la fase como no revisada en "Qué no se revisó" y pregunta al final contra qué se podría validar.

El objetivo es recalcular por un camino **independiente** del código que genera los datos algunas cifras clave y compararlas con lo que muestra la página. Si reutilizas las funciones del generador, solo compruebas que el código es igual a sí mismo.

- Toma 3 a 5 cifras que el lector mira primero (los KPI del resumen) más un corte fino (una categoría, una semana, una zona) y recalcúlalas desde la fuente con pandas o SQL directo.
- Revisa las exclusiones y reglas de negocio que documente el proyecto. Una regla mal aplicada suele verse como una diferencia pequeña y pareja.
- Revisa la fecha de corte de los datos: debe ser la de la última actualización esperada. Datos viejos con cifras correctas siguen siendo un hallazgo.
- Si la fuente no está disponible, dilo y valida contra la copia local más reciente, marcando el chequeo como parcial.
- Diferencias: anota la cifra de la página, la recalculada, la diferencia y tu hipótesis de causa. No redondees para que cuadre.

## 2. Página: que funcione en el navegador

Usa el navegador integrado de la app (`mcp__Claude_Browser__*`). `agent-skills:browser-testing-with-devtools` solo sirve si tienes instalado el MCP chrome-devtools.

- Abre la página. Si lee datos con `fetch`, necesita servidor: levanta uno (`python -m http.server` desde la carpeta raíz del sitio) como dev server de la vista previa (`.claude/launch.json`).
- Recorre cada pestaña y cada filtro principal. Después de cada cambio revisa: que los números se actualicen y sigan siendo coherentes entre sí (el total de una tabla igual al KPI que lo resume), que no queden gráficos vacíos y que los tooltips digan lo que deben.
- Si hay gráficos, lee sus valores directo con `javascript_tool` (en Chart.js, `Chart.getChart('<id>').data`) y compáralos con lo recalculado en la fase 1: es más exacto que leer la captura.
- Confirma que los títulos y rótulos describen lo que muestran los datos con los filtros por defecto (ej. un título "A + B" cuando el filtro inicial solo marca A).
- Revisa qué período muestran los KPI principales: si es el mes o la semana en curso, tiene que decir que es parcial; compararlo contra un período completo sin avisar confunde.
- **Controles que saltan al hacer clic.** En cada selector segmentado, pastilla o pestaña, mide la posición antes y después del clic: `getBoundingClientRect()` del control y de su contenedor (`x`, `y`, `width`, `height`). Si algo se mueve aunque sea 1 px, es un hallazgo. Causas típicas:
  - un `border`, `font-weight` o `padding` que cambia solo en el estado activo (`aria-pressed`);
  - el texto del subtítulo o la leyenda de al lado cambia de largo, salta de línea y empuja el control;
  - el gráfico de abajo cambia de alto y la página se reacomoda.

  Arreglo sugerido: mismo borde en todos los estados (transparente si no está activo), `font-weight` fijo o reservado, y un alto mínimo para el subtítulo o la leyenda que cambian.
- **Valores que cambian de largo al elegir otra opción.** Fechas del rango ("1 dic" → "25 nov"), cifras de KPI, contadores ("4 de 5 tipos"), nombres de zona o categoría. Si el texto cambia de ancho, puede mover toda la barra o fila donde está. Prueba cada opción del filtro y mide con `getBoundingClientRect()` la `x` de los controles vecinos y el ancho del contenedor antes y después: deben quedar iguales. Prueba también los casos extremos de largo (día de 1 contra 2 dígitos, mes corto contra largo, cifra de 3 contra 5 dígitos). Arreglo sugerido: ancho fijo para el texto que cambia (en `em` o `ch`, con `white-space:nowrap`), alineado hacia el lado que no empuja a los controles, y `font-variant-numeric:tabular-nums`.
- **Tarjetas de una misma fila con distinto alto.** Cuando dos o más cuadros comparten un `div` en grid o flex, el contenido de uno puede quedar mucho más corto que el del otro: menos filas en una tabla, una lista vacía, un texto que cambia según el filtro. El resultado es un bloque blanco. Pega `scripts/huecos.js` en `javascript_tool` y llama `huecos()` en **cada pestaña y con cada opción de los filtros que cambian el contenido**, porque el hueco aparece con algunos valores y no con otros; repítelo en 1440 y 1024 de ancho. Reporta la tarjeta, el contenedor, los px de blanco y con qué filtro aparece. Desde 40 px es hallazgo Medio y desde 100 px es Alto. En filas de KPI, un vacío de 40 a 50 px por un subtítulo más corto es Bajo. Arreglo sugerido, según el caso:
  - la más corta llena el alto de la fila (`align-self:stretch` y la tabla o lista con `flex:1`), o la más alta queda con alto máximo y scroll interno;
  - un estado vacío con texto ("Sin datos en Z3") en vez de una tabla de 0 filas;
  - filas de relleno hasta un mínimo;
  - si los dos cuadros no tienen relación, apilarlos en vez de ponerlos lado a lado.
- **Pasada de verificación: bordes inferiores a la misma altura.** `huecos()` solo avisa desde 40 px, así que no ve los restos chicos que se notan a simple vista (ej. un relleno por filas enteras de 30 px que deja la tarjeta 16 px más corta que su vecina). Después de `huecos()`, y siempre después de corregir un hueco, llama `desalineadas()` (en el mismo `scripts/huecos.js`) con las mismas pestañas, filtros y anchos (1440, 1180 y 1024). Toda fila de tarjetas lado a lado debe terminar con una diferencia de 0 a 1 px. Las dos funciones solo comparan hijos que se ven como caja (con borde, fondo o sombra): dos columnas sin borde dentro de una misma tarjeta pueden tener distinto alto sin que se vea un escalón, y eso no es hallazgo. Cualquier diferencia mayor es un hallazgo Bajo. Si la corrección usa relleno, el arreglo sugerido es completar el resto con `min-height` igual al alto de la vecina, y quitarlo cuando las tarjetas se apilan.
- Revisa la consola (`read_console_messages`, solo errores) y las peticiones fallidas (`read_network_requests`).
- Prueba 1440, 1024 y 768 de ancho con `resize_window` (y 375 si la página debe verse en teléfono). Para detectar desborde: `document.documentElement.scrollWidth > innerWidth`.
- Deja el tamaño en `desktop` al terminar y toma una captura de lo más relevante como evidencia.

## 3. Marca y consistencia

Si el perfil define una marca, revisa contra ella. Si no, busca la guía del proyecto (README, tokens CSS en `:root`, otras páginas del mismo sitio) y revisa colores, tipografía, encabezado y navegación compartida contra eso. Sin ninguna guía, revisa solo consistencia interna: los mismos colores, tamaños y espaciados para las mismas cosas, y contraste suficiente del texto (4.5:1 en texto normal).

## 4. Seguridad y privacidad

- La página y sus datos no deben traer datos personales que no necesita mostrar: RUT u otros identificadores, direcciones, nombres de clientes o personas, teléfonos, correos. El script los busca por patrón y por nombre de campo; revisa a mano lo que marque y confirma con el proyecto qué campos están permitidos.
- Texto que viene de una fuente externa (API, Excel, formulario) se escapa antes de insertarlo en el HTML (`textContent` o una función de escape, no `innerHTML` con datos crudos).
- Parámetros de URL validados antes de usarse.
- Recursos externos (CDN, Google Fonts): repórtalos; son FAIL si el sitio no debe depender de terceros (perfil o proyecto lo dicen), WARN si no.
- Nada de datos crudos, bases de datos (`.sqlite`, `.db`), credenciales ni archivos de pruebas dentro de la carpeta que se publica.

## 5. Código: lo que sobra

Busca código que ya no se usa o que quedó desplazado por una feature nueva. No es un error visible, pero cada sobra es algo que el próximo cambio tiene que entender, mantener o romper sin saberlo. Revisa la página y, si existe, el script que genera sus datos.

1. El script ya marca las sospechas automáticas: clases CSS que ningún elemento usa, funciones JS definidas y nunca llamadas, campos del payload que la página no lee y archivos de la carpeta que la página no referencia. Confirma cada una a mano antes de reportarla: una clase armada con `'kb-' + x` o `${}` y una función que se llama desde `onclick=` salen como falsos positivos.
2. Después, lee el código buscando lo que el script no ve:
   - **Features desplazadas:** una función, sección o cálculo viejo que quedó vivo al lado del que lo reemplazó (dos formas de calcular lo mismo, un gráfico antiguo oculto con `display:none`, una pestaña sin botón). Revisa el historial (`git log`) o el handoff para saber qué se reemplazó.
   - **Duplicados:** dos funciones que hacen lo mismo con otro nombre (formateo de montos, escape, porcentajes), bloques de CSS repetidos con diferencias mínimas, tokens de color que repiten el mismo valor.
   - **Payload gordo:** campos que el generador calcula y la página nunca muestra. Pesan en la carga y además pueden exponer datos de más (cruza con la fase 4).
   - **Ramas muertas:** `if` sobre condiciones que ya no pueden darse, parámetros de URL que nada lee, código comentado y restos de mockups.
   - **Copias de más:** carpetas `_checkpoints/`, `*_v2.html` o mockups dentro de la carpeta publicada.
3. Para cada sobra, anota el archivo y la línea, la evidencia de que no se usa y si borrarla tiene riesgo. Gravedad: Medio si confunde o pesa en la carga, Bajo si es solo limpieza. El frente en la tabla del informe es "Código".

## Informe

Responde con esta estructura, en español, con hallazgos concretos (archivo, línea o selector, cifra):

```
# QA · <página> · <fecha>
Veredicto: Listo para publicar | Publicable con observaciones | No publicar
Alcance: perfil usado, qué fases se hicieron completas, cuáles parciales y por qué.

## Hallazgos
| # | Gravedad | Frente | Hallazgo | Evidencia | Sugerencia |
Gravedad: Crítico (cifra errónea visible, dato sensible expuesto, página rota) ·
Alto (regla de negocio mal aplicada, pestaña o filtro roto, datos desactualizados) ·
Medio (inconsistencia menor, problema en un ancho, marca) · Bajo (detalle).

## Cifras verificadas
| Cifra | Página | Fuente | Diferencia |

## Qué no se revisó
```

Guarda el informe donde el perfil diga. Sin perfil, si el proyecto tiene una carpeta de handoffs o docs, guárdalo ahí como `QA_<PAGINA>_<aaaa-mm-dd>.md`; si no, ofrece guardarlo.

Ordena los hallazgos de más a menos grave. Si no hay hallazgos en un frente, dilo en una línea en vez de omitirlo. Termina ofreciendo corregir los hallazgos, empezando por el más grave.
