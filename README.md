# claude-flujo

Mi flujo de desarrollo con Claude Code: los plugins y skills que uso, las reglas que le doy a Claude para elegir entre ellos, y **Prompt Master**, una barra sobre el cuadro de mensaje.

**Diagrama del flujo:** qué hace Claude con un pedido nuevo, paso a paso y con el modelo de cada uno. La versión interactiva está en [`docs/flujo.html`](docs/flujo.html) (descárgala y ábrela en el navegador).

![Flujo de trabajo con Claude Code](docs/flujo.png)

## Qué hace Prompt Master

- **✨ Prompt Master**: reescribe tu borrador en un prompt más claro y lo deja en el cuadro para que lo revises antes de enviar. También como `/prompt-master`.
- **Selectores de skills**: eliges una skill y su subcomando (graphify, archify, diagram-design, design-taste-frontend, humanizer, qa-web, agent-skills) y lo antepone a tu borrador.
- **Indicador**: arriba a la derecha de la barra muestra modo · modelo · esfuerzo, por ejemplo `⚡ Auto · Sonnet · medio`. Se actualiza al enviar un mensaje o cuando Claude termina de usar una herramienta, no en vivo.

Los selectores de skills que no tengas instaladas no hacen nada útil; instálalas (abajo) o ignóralas.

## 1. Instalar Prompt Master

El repositorio es privado: necesitas acceso en GitHub y tener git conectado a GitHub en tu PC (una llave SSH, o `gh auth login` y luego `gh auth setup-git`). La instalación no pide credenciales.

En una sesión de Claude Code en la terminal:

```
/plugin install prompt-master --marketplace felipeaurtubiam/claude-flujo
```

Responde `y` para agregar el marketplace y elige el alcance de usuario. Desde una shell:

```bash
claude plugin install prompt-master --marketplace felipeaurtubiam/claude-flujo
```

En la app de escritorio, donde `/plugin` no funciona: haz clic en + junto al cuadro de mensaje, luego Plugins, Add marketplace con `felipeaurtubiam/claude-flujo`, y luego Add plugin.

## 2. Plugins que uso

```
/plugin marketplace add https://github.com/addyosmani/agent-skills.git
/plugin install agent-skills@addy-agent-skills
/plugin marketplace add https://github.com/DietrichGebert/ponytail.git
/plugin install ponytail@ponytail
/plugin marketplace add anthropics/knowledge-work-plugins
/plugin install data@knowledge-work-plugins
```

- **agent-skills**: flujo spec → plan → implementación con tests → revisión, y agentes revisores (código, seguridad, tests, rendimiento web).
- **data**: dashboards HTML (`data:build-dashboard`) y gráficos en Python (`data:create-viz`).
- **ponytail**: Claude escribe el cambio más chico que resuelve el problema completo.

## 3. Skills sueltas

Van en `~/.claude/skills/<nombre>/`. Cada repositorio explica cómo instalarla en su README:

| Skill | Para qué | Repositorio |
|---|---|---|
| **graphify** | grafo de conocimiento del código (`pip install graphifyy`) | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) |
| **archify** | diagramas técnicos y páginas explicativas | [tt-a1i/archify](https://github.com/tt-a1i/archify) |
| **diagram-design** | diagramas de proceso y negocio | [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) |
| **design-taste-frontend** | diseño de páginas web | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) |
| **humanizer** | quita el tono "escrito por IA" de un texto | [blader/humanizer](https://github.com/blader/humanizer) |

Un atajo: pégale a Claude la URL del repositorio y pídele que lo revise y lo instale.

### qa-web (incluida en este repo)

QA de cualquier página o dashboard: cifras contra su fuente, la página en el navegador integrado de la app (pestañas, filtros, controles que saltan, huecos entre tarjetas, consola, anchos), marca, datos sensibles y código que sobra. Entrega un informe por gravedad y no corrige nada sin que se lo pidas.

Cópiala a tu carpeta de skills:

```bash
cp -r extras/qa-web ~/.claude/skills/
```

Úsala con `/qa-web <ruta o URL>` o desde su selector en la barra. Para un sitio que revisas seguido, crea un perfil copiando `perfiles/ejemplo/` (rutas, fuentes de datos, marca). Corre en Opus con esfuerzo alto (`model` y `effort` en su `SKILL.md`), así que gasta más límite de uso; cámbialos si prefieres.

## 4. Reglas para Claude

Copia lo que te sirva de [`CLAUDE.plantilla.md`](CLAUDE.plantilla.md) a tu `~/.claude/CLAUDE.md`. Le dice a Claude qué flujo seguir en algo nuevo y qué skill usar cuando varias calzan.

## 5. Modelo y esfuerzo

- **Sonnet** por defecto para el día a día; **Opus** a mano para algo nuevo o un problema difícil. Las skills del flujo no fijan modelo: heredan el de la sesión, así que el cambio a Opus lo haces tú en el selector. La excepción es `qa-web`, que fija el suyo.
- Así queda por paso del flujo (es el del diagrama):

  | Paso | Modelo |
  |---|---|
  | Aclarar la idea, Especificar, Planificar | **Opus** (pensar) |
  | Trabajar directo, Implementar, Revisar, Cerrar | **Sonnet** (ejecutar) |

  Si un error en la revisión te saldría caro, sube también **Revisar** a Opus.
- Una skill puede forzar su modelo y esfuerzo con `model: opus` y `effort: high` en el encabezado de su `SKILL.md`; aplica solo mientras corre la skill.
- **¿Y `opusplan`?** Claude Code trae esta opción (`/model opusplan`): usa Opus en modo plan y Sonnet al ejecutar. Yo no la uso porque trabajo en la app de escritorio, que no la soportaba cuando la probé (noviembre de 2026); por eso cambio el modelo a mano. Si trabajas en la terminal, te ahorra ese paso, siempre que uses el modo plan.
