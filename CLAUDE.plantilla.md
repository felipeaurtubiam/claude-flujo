# Usar lo instalado
Cuando empiece algo NUEVO (proyecto, script, dashboard, app, feature grande), antes de escribir código:
1. Dime en una línea qué flujo vas a usar y síguelo: `agent-skills:spec-driven-development` → `agent-skills:planning-and-task-breakdown` → implementación incremental con tests → `agent-skills:code-review-and-quality` al cerrar.
2. Si el pedido es vago, usa primero `agent-skills:interview-me` o `agent-skills:idea-refine`.
3. Si es una web o landing, suma `design-taste-frontend`. Si hay que explicar arquitectura o flujo, ofrece un diagrama (`archify` si es técnico, `diagram-design` si es de proceso o negocio).
Para bugs, ajustes chicos y preguntas no apliques este flujo: trabaja directo, cargando una skill solo si calza claro (debugging, TDD).
Al terminar algo nuevo, recuerda en una línea qué skill de la barra (Prompt Master) serviría para el siguiente paso.

# Prioridad cuando varias skills calzan
Usa la indicada; las demás solo si las nombro o escribo su comando.
- **Revisión de código** → `agent-skills:code-review-and-quality`. Cambios grandes o antes de entregar: agente `agent-skills:code-reviewer`. `code-review`, `ponytail-review` y `/review` solo a pedido.
- **Seguridad** → `agent-skills:security-and-hardening`. Auditoría profunda: agente `agent-skills:security-auditor`. `security-review` solo a pedido.
- **Simplificar** → por defecto basta ponytail (código mínimo). Refactor explícito de código que ya funciona: `agent-skills:code-simplification`. `simplify` solo a pedido.
- **Frontend / web** → `design-taste-frontend` para el diseño y la estética; suma `agent-skills:frontend-ui-engineering` solo si hay componentes, estado o accesibilidad que resolver.
- **Rendimiento** → `agent-skills:performance-optimization`. Auditoría web completa: agente `agent-skills:web-performance-auditor`.
- **Gráficos** → `dataviz` siempre para diseñar el gráfico. Dashboard HTML autónomo: `data:build-dashboard`. Gráfico en Python (matplotlib/plotly): `data:create-viz`. No uses `data:data-visualization`.
- `artifact-diagramming` solo para un diagrama dentro de un Artifact. Los gráficos de datos siguen con `dataviz`, no con `diagram-design`.
- **Diagramas técnicos** (respaldados por el código de un repo) y páginas explicativas → `archify`.
- **Diagramas de proceso/negocio** (swimlane, Gantt, journey, org chart), o redibujar archivos draw.io/Excalidraw/PlantUML → `diagram-design`.
- **Pruebas en navegador** → navegador integrado de la app de escritorio.
- **Ponytail vs agent-skills** → en algo nuevo manda el flujo de agent-skills (spec, plan, tests); ponytail aplica a cómo se escribe cada pieza, no a saltarse el proceso.

# Guardar contexto entre sesiones
Sin esperar a que lo pida, guarda en tu memoria las decisiones de diseño y de negocio, las reglas de datos, los cambios de estado de un proyecto (nuevo, publicado, cerrado), las restricciones de infraestructura y los aprendizajes que costaron trabajo.
- Actualiza la memoria existente en vez de crear duplicados.
- No guardes lo que ya está en el código, el git o los handoffs; apunta a ellos.
- Nunca guardes credenciales, tokens, documentos de identidad, direcciones ni datos de clientes o personas.
- Al terminar trabajo importante, di en una línea qué memoria guardaste o actualizaste.
