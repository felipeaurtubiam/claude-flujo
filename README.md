# claude-flujo

Mi flujo de desarrollo con Claude Code: los plugins y skills que uso, las reglas que le doy a Claude para elegir entre ellos, y **Prompt Master**, una barra sobre el cuadro de mensaje.

## Qué hace Prompt Master

- **✨ Prompt Master**: reescribe tu borrador en un prompt más claro y lo deja en el cuadro para que lo revises antes de enviar. También como `/prompt-master`.
- **Selectores de skills**: eliges una skill y su subcomando (graphify, archify, diagram-design, design-taste-frontend, humanizer, agent-skills) y lo antepone a tu borrador.
- **Indicador**: al inicio de la barra muestra modo · modelo · esfuerzo, por ejemplo `⚡ Auto · Sonnet · medio`. Se actualiza al enviar un mensaje o cuando Claude termina de usar una herramienta, no en vivo.

Los selectores de skills que no tengas instaladas no hacen nada útil; instálalas (abajo) o ignóralas.

## 1. Instalar Prompt Master

El repositorio es privado: necesitas acceso en GitHub y tener git conectado a GitHub en tu PC (una llave SSH, o `gh auth login` y luego `gh auth setup-git`). La instalación no pide credenciales.

En una sesión de Claude Code en la terminal:

```
/plugin install prompt-master --marketplace <usuario>/claude-flujo
```

Responde `y` para agregar el marketplace y elige el alcance de usuario. Desde una shell:

```bash
claude plugin install prompt-master --marketplace <usuario>/claude-flujo
```

En la app de escritorio, donde `/plugin` no funciona: haz clic en + junto al cuadro de mensaje, luego Plugins, Add marketplace con `<usuario>/claude-flujo`, y luego Add plugin.

## 2. Plugins que uso

```
/plugin marketplace add https://github.com/addyosmani/agent-skills.git
/plugin install agent-skills@addy-agent-skills
/plugin marketplace add https://github.com/DietrichGebert/ponytail.git
/plugin install ponytail@ponytail
```

- **agent-skills**: flujo spec → plan → implementación con tests → revisión, y agentes revisores (código, seguridad, tests, rendimiento web).
- **ponytail**: Claude escribe el cambio más chico que resuelve el problema completo.

## 3. Skills sueltas

Van en `~/.claude/skills/<nombre>/`:

- **graphify**: arma un grafo de conocimiento del código (`pip install graphifyy`).
- **archify**: diagramas técnicos y páginas explicativas.
- **diagram-design**: diagramas de proceso y negocio.
- **design-taste-frontend**: diseño de páginas web.
- **humanizer**: quita el tono "escrito por IA" de un texto.

Pregúntame de dónde saqué cada una.

## 4. Reglas para Claude

Copia lo que te sirva de [`CLAUDE.plantilla.md`](CLAUDE.plantilla.md) a tu `~/.claude/CLAUDE.md`. Le dice a Claude qué flujo seguir en algo nuevo y qué skill usar cuando varias calzan.

## 5. Modelo y esfuerzo

- **Sonnet** por defecto para el día a día; **Opus** a mano para algo nuevo o un problema difícil.
- Una skill puede forzar su modelo y esfuerzo con `model: opus` y `effort: high` en el encabezado de su `SKILL.md`; aplica solo mientras corre la skill.
- `opusplan` (Opus al planificar, Sonnet al ejecutar) funciona en la terminal, pero la app de escritorio no lo soporta.
