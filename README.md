# abm-harness

> **En corto:** un arnés de trabajo para agentes de código (Claude Code sobre todo). Le da a cada proyecto unas reglas, unos carriles según el riesgo, comprobaciones automáticas y un revisor que no escribió el código. Se instala dentro del proyecto con un plan que apruebas antes, y se quita igual.

English: [README.en.md](README.en.md)

## Inicio rápido

Necesitas Node 20 o superior, git y pnpm. En la raíz de tu proyecto (detalle en [Instalar y desinstalar](#instalar-y-desinstalar)):

```sh
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 init                      # enseña el plan; no escribe nada
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 init --accept-plan <id>   # instala exactamente ese plan
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 update                    # plan para actualizar; se acepta igual
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 doctor                    # comprueba la instalación; no cambia nada
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 remove                    # plan para quitar lo que instaló
```

## Qué es el arnés

Un modelo bueno sin arnés toca archivos que no debía, se olvida de lo que le dijiste hace tres mensajes o te entrega 1000 líneas que nadie revisa. El arnés es todo lo que rodea al modelo para que trabaje con disciplina: reglas escritas, scripts que las comprueban, un camino por tipo de tarea y alguien que revise el resultado.

Este repo tiene dos cosas:

- **El arnés (ABMH)**, en `harness/`: reglas de trabajo, carriles, peajes, packs de reglas con sus scripts, fichas de agente, skills, el revisor y la página de evidencias.
- **El instalador (`abmh`)**, un script de Node sin dependencias que copia el arnés dentro de un proyecto, le enseña al asistente dónde está y lo puede quitar sin dejar rastro.

Funciona con Claude Code, Codex, Gemini, Cursor y OpenCode, pero las piezas que necesitan subagentes (el revisor, la revisión de SPEC) solo van con Claude Code.

## Cómo funciona

La confianza se pone en este orden: primero el propio código (arquitectura, tipos, lint, tests), luego las reglas automáticas, luego la verificación con evidencias reales y, al final, la prosa (reglas escritas, memorias) solo para lo que pide criterio. Por eso, si una corrección se repite, se escribe un check que la compruebe.

### El camino de una petición

1. **Riesgo primero.** El agente mide el riesgo y, si hay trabajo, lo dice en la primera línea: `Carril: Cambio — …`.
2. **Carril.** El carril fija los pasos y los documentos:

   | Carril | Para qué | Documentos |
   |---|---|---|
   | Consulta | Explicar, comparar, auditar, proponer. Solo lectura | ninguno |
   | Cambio | Trabajo autorizado y acotado (el de por defecto) | ninguno: objetivo y «hecho cuando» en el chat o el ticket |
   | SPEC | Lo delicado y lo que dura varias sesiones | un SPEC; lista de tareas solo si es grande |
   | Bug | Algo roto, que falla o va lento | diagnóstico y test que falla antes y pasa después |
   | Deploy | Publicar por el circuito que ya existe | checklist, vuelta atrás y tu OK en cada escritura en la nube |

   Va siempre por SPEC, venga del carril que venga: esquema de base de datos o migraciones, auth y RLS, pagos, reglas fiscales, contratos entre módulos, borrado de datos y nube o infraestructura.
3. **Mini plan.** Antes del primer cambio, el agente te dice en 1 a 4 puntos qué ha entendido, qué va a cambiar y qué no, y espera tu sí. Con «sin plan» o «hazlo directo» empieza ya, salvo en lo que va siempre por SPEC. Si pides revisar u opinar, responde con una propuesta y para.
4. **Construir.** El agente trabaja en la sesión principal. Reparte a subagentes solo si el trabajo se parte en piezas grandes e independientes o si una obra larga necesita contexto limpio.
5. **Checks al editar.** Si conectas el hook (el instalador no lo hace, ver [Límites conocidos](#límites-conocidos)), al guardar un archivo de código el hook pasa las reglas rápidas (dominio puro, 300 líneas, sin comentarios, sin `any`, sin textos fuera de i18n) y dice cómo arreglar lo que falle.
6. **Peaje Prueba.** `verify.sh`, tests y packs de reglas. En cambios de interfaz, además, la página de evidencias.
7. **Peaje Revisión.** El propio agente lanza un revisor con contexto limpio (Claude Sonnet), que mira el diff, la petición y lo que el agente dice haber hecho. Primer REJECTED: arregla y vuelve a pedir revisión. Segundo REJECTED: para y te avisa.
8. **Informe.** Abre con `En corto:` (qué pasó, qué tienes que decidir tú, siguiente paso) y como mucho tres decisiones con la respuesta recomendada.

### Las piezas

- **Baseline** (`.abmh/core/AGENT_BASELINE.md`): las reglas universales. Una regla se cambia en un solo sitio: aquí para todos los proyectos o en el `AGENTS.md` del proyecto para ese. Se carga en cada sesión, así que se queda por debajo de 8 KB: los procedimientos (forma del informe final en `core/templates/POST_FLIGHT.template.md`, niveles de revisión en `gates/review.md`) se leen solo cuando hacen falta, y el historial de versiones está en `CHANGELOG.md`.
- **Carriles** (`.abmh/lanes/`) y **peajes** (`.abmh/gates/`: Prueba, Revisión, Diseño, SEO, Seguridad, Despliegue). Los carriles dicen qué camino sigue la petición; los peajes, por dónde tiene que pasar antes de darse por hecha.
- **Packs de reglas** (`.abmh/packs/` y `.abmh/checks/`): cada regla tiene un id (COD, COM, SEC, MIG, DEP, DSN, SEO) y un script que la prueba. `sh .abmh/checks/check.sh prueba` (o `seguridad`, `despliegue`, `diseño`, `seo`) da PASS, FAIL o NOT RUN por regla. Lo que no se pudo ejecutar sale como NOT RUN y nunca cuenta como hecho.
- **Revisor** (`.abmh/reviewer/`): `review.sh` lanza la revisión. Antes, el radar (`radar.sh`) mira el diff: si toca algo delicado (entrar, permisos, subidas, SQL con datos del usuario, HTML sin escapar, datos personales, secretos, dependencias, nube, pagos), el revisor añade una pasada de seguridad con las preguntas de `core/protocols/SECURITY-LENS.md` y revisa a nivel alto; si no toca nada, no cuesta nada. Un hook de cierre no deja terminar el turno, una vez, mientras el diff de la sesión no tenga veredicto. Deja parar sin frenar si el último mensaje lleva ❓ (espera tu decisión) o si queda una tarea en segundo plano. Si la pregunta con ❓ trata de la propia revisión («¿lanzo la revisión?»), frena igual: la revisión nunca se pregunta. Un cambio hecho por un comando solo cuenta para la sesión si cae dentro de la carpeta donde empezó, así no carga con lo que escribe otra sesión del mismo repo.
- **Página de evidencias** (`.abmh/evidence/`, apagada por defecto): hace capturas antes (rama base) y después (tu copia de trabajo) de las pantallas pedidas y monta un HTML local con las dos al lado. Un modelo barato solo describe lo que se ve; quien aprueba eres tú mirando.
- **Git hook** `pre-push`: bloquea un push con secretos, con archivos de `.claude/` o con configuraciones de agentes que un gusano podría plantar (`.gemini/`, `.cursor/`, `.github/setup.js`, un `.vscode/tasks.json` que se ejecuta al abrir la carpeta), y que un agente empuje a `main` o `master`.
- **Fichas de agente** (`.abmh/agents/`): Coder y Revisor. Lo que pide cada tipo de trabajo (diseño, despliegue, bugs) está en su carril y sus puertas; solo el revisor tiene sesión propia.
- **Docs del proyecto** (`00-docs/`): `LEEME`, `STATUS`, `MEMORY`, `GAPS` y `decisions/`, cada uno con su lector y un resumen de tres líneas.

La explicación completa, para personas y agentes, está en `harness/core/HOW_IT_WORKS.md`.

### Qué puedes esperar

- Antes de tocar nada, el agente dice el carril y el riesgo, te enseña un mini plan y espera tu sí. Lo delicado pasa por un SPEC que apruebas tú.
- Cada tarea acaba con pruebas ejecutadas de verdad y con el veredicto de un revisor que no la escribió.
- El informe empieza por lo que tienes que decidir, y las malas noticias van ahí arriba.
- La nube, la base de datos alojada y `main` no se tocan sin tu OK explícito.
- Lo que no se pudo comprobar sale como NOT RUN.

Lo que no hace: sustituir tus tests o tu CI, decidir por ti si el resultado es lo que querías ni hacer commit o push al instalarse. Tampoco obliga a un agente que se salta las instrucciones; por eso las reglas importantes llevan un script detrás.

## Instalar y desinstalar

### Requisitos

Node 20 o superior, git y pnpm. El instalador no usa npm ni npx. La página de evidencias necesita además Playwright en el proyecto.

### Instalar

Descarga el repo una vez (el alias es opcional: con él, `abmh init` equivale a la línea completa de abajo):

```sh
git clone https://github.com/AlexBonet/abm-harness.git ~/abm-harness
alias abmh='node ~/abm-harness/bin/abmh.mjs'
```

En la raíz del proyecto (la carpeta que contiene `.git`):

```sh
node ~/abm-harness/bin/abmh.mjs init                      # enseña el plan; no escribe nada
node ~/abm-harness/bin/abmh.mjs init --accept-plan <id>   # instala exactamente ese plan
```

El plan se ve así (resumido):

```
abmh init plan for /ruta/a/tu-proyecto
plan id: c32bb855310e…
[harness]
  create-file .abmh/core/ (34 files) - harness file
[claude]
  link .claude/skills/spec -> .abmh/skills/spec - expose to the assistant
[instructions]
  block AGENTS.md - add the harness block to the existing file
[hooks]
  config core.hooksPath=.abmh/hooks - run the harness git hook

Nothing is written until you accept this exact plan:
  node ~/abm-harness/bin/abmh.mjs init --accept-plan c32bb855310e…
```

Si el proyecto cambia entre el plan y la aceptación, el instalador se niega (`ABMH_PLAN_CHANGED`, código 3) y pide otro plan. En una terminal, `init` pregunta lo que no puede detectar (perfil, asistentes, pack de SEO, CI); con `--yes` o sin terminal no pregunta. Repetir `init` en un proyecto instalado no cambia nada.

### Qué queda escrito

| Dónde | Qué |
|---|---|
| `.abmh/` | Copia del arnés, `manifest.json` (registro de todo lo instalado) y `harness.yaml` (versión, perfil, carpeta de docs, packs). |
| `00-docs/` | `LEEME.md`, `STATUS.md`, `MEMORY.md`, `GAPS.md` y `decisions/` (ruta con `--docs-dir`). |
| `.claude/skills/`, `.claude/agents/` | Enlaces a `.abmh/` para Claude Code. |
| `.claude/settings.json` | Los hooks del revisor (inicio de sesión y cierre de turno) y el recordatorio del mini plan en cada mensaje. Lo que ya tenías se respeta. |
| `.agents/skills/` | Enlaces a las skills para Codex, Gemini, Cursor y OpenCode. |
| `AGENTS.md`, `GEMINI.md` | Un bloque entre `<!-- abmh:start -->` y `<!-- abmh:end -->`. Si el archivo no existe, se crea; lo tuyo no se toca. |
| `.git/config` | `core.hooksPath` apuntando a `.abmh/hooks`, solo si el repo no tiene ya hooks propios. |

No toca nada fuera del proyecto, no lee ni escribe `.env` y nunca hace commit ni push: haz tú el commit de `.abmh/` si quieres compartirlo.

### Opciones de `init`

| Opción | Qué hace |
|---|---|
| `--assistants claude,codex,gemini,cursor,opencode` | Para qué asistentes instalar (por defecto, todos). |
| `--profile universal` o `abm-estricto` | `universal` (por defecto) instala lo imprescindible; `abm-estricto` añade `strict.md` (pnpm, arquitectura limpia, cero comentarios) y las plantillas de proyecto de ABMS. |
| `--packs code-kotlin`, `code-astro-react`, `code-swift`, `data`, `design` o `seo` | Añade un pack que la detección no vio. Sin stack detectado queda «pendiente» y se completa con `update --packs <id>`. |
| `--lang es` o `en` | Idioma de «Resumen» y «En corto» (por defecto, español). |
| `--docs-dir <carpeta>` | Raíz de los docs (por defecto `00-docs`). También en `update`. |
| `--ci` | Escribe también `.github/workflows/abmh-ci.yml`. |
| `--no-hooks` | No instala el git hook ni los hooks del revisor en `.claude/settings.json` (te quedas sin el freno de cierre de turno y sin el recordatorio del mini plan). |
| `--yes` | No pregunta aunque haya terminal. |
| `--root <carpeta>` | Instala en otra carpeta. |
| `--accept-plan <id>` | Aplica el plan con ese id. |

### Comprobar la instalación

`node ~/abm-harness/bin/abmh.mjs doctor` no cambia nada. Da una línea por comprobación (`OK`, `FAIL` o `NOT RUN`) y, en cada `FAIL`, cómo arreglarlo: manifiesto y versión (D1), archivos y enlaces sin tocar (D2), git hook (D3), packs (D4), docs (D5) y los peajes de seguridad y despliegue (SEC, DEP). Salida: 0 todo OK · 1 algún FAIL · 2 solo NOT RUN.

### Actualizar

```sh
cd ~/abm-harness && git pull    # trae el arnés nuevo
node ~/abm-harness/bin/abmh.mjs update                     # en el proyecto: plan nuevo, se acepta igual que init
```

`update` no pisa lo que hayas editado a mano: lo salta y lo lista.

### Desinstalar

```sh
node ~/abm-harness/bin/abmh.mjs remove                      # enseña qué quitaría
node ~/abm-harness/bin/abmh.mjs remove --accept-plan <id>   # lo quita
```

- Borra solo lo que el manifiesto dice que instaló y sigue igual. Lo que editaste se queda y se lista.
- Del `AGENTS.md` quita solo el bloque; si lo creó el instalador y solo tenía el bloque, borra el archivo. Igual con los hooks de `.claude/settings.json`.
- Si una instalación se cortó a medias, `remove` también funciona. Si algo falla, no borres a mano: usa `remove`.

### Migrar `shared-domain/` a `00-docs/`

```sh
node ~/abm-harness/bin/abmh.mjs migrate
```

Enseña un plan y no escribe nada. Al aceptarlo con `--accept-plan <id>` guarda una copia `.tar.gz` en `<carpeta padre>/_backups/` (otra carpeta con `--backup-dir`; es lo único que se escribe fuera del proyecto), renombra la carpeta y cambia las rutas en los textos. No borra nada. `migrate --restore <copia.tar.gz>` lo deshace.

### Códigos de salida

0 bien · 2 uso incorrecto · 3 el plan cambió · 4 rechazado por seguridad o conflicto · 5 falló al aplicar.

## Skills

El núcleo son diez. Siete viajan con el arnés: `spec`, `abms-spec-review`, `grill`, `wizard`, `diagnose`, `humanizador` y `security-audit`. Tres son de Claude Code y solo se nombran: `code-review`, `simplify` y `security-review`.

- Una skill entra solo si sustituye a otra o arregla un fallo medido. Ampliar el núcleo lo decide una persona y edita `tests/skills.test.mjs`.
- `grill` y `wizard` solo se usan si se piden por nombre; `diagnose` puede invocarse sola. `abms-spec-review` (cuatro revisores con contexto limpio) solo a petición o para un SPEC de riesgo alto. `humanizador` reescribe textos en español para personas (web, redes, mensajes, README) para que no suenen a IA; si la carpeta de docs tiene `VOICE.md`, sigue esa voz.
- `security-audit` es la auditoría de seguridad a fondo, solo a petición: mapa de amenazas, al menos dos pasadas independientes, cada hallazgo demostrado contra el entorno local (nunca producción), un verificador limpio que intenta tumbarlo y arreglos con test. Toma ideas de la skill `security-audit` de Cloudflare y de Mantis de Google (ver `NOTICES.md`). Lo diario lo cubre el radar del revisor.
- Packs nombrados y no instalados: web (`impeccable`, `landing`, `design:accessibility-review`, `design:design-system`) y deploy (`wrangler`, `workers-best-practices`, `web-perf`, `engineering:deploy-checklist`).

## Límites conocidos

- El hook de checks al editar está en `.abmh/checks/edit-check.sh`, pero el instalador no lo conecta: se añade a mano en los ajustes de Claude Code (PostToolUse).
- Algunas plantillas (sobre todo las del perfil `abm-estricto`) conservan ejemplos pensados para ABMS; en un proyecto ajeno pueden no aplicar tal cual.
- `abms-spec-review`, los revisores y los hooks del revisor solo van con Claude Code.
- Con husky u otro gestor de hooks, `init` no instala el git hook: el escaneo de secretos corre solo en el CI. `doctor` lo dice.
- Si el proyecto ignora `.claude/skills/` o `.agents/skills/` en su `.gitignore`, los enlaces existen en tu copia pero no se comparten.
- `RELEASE.md` y `RECOVERY.md` se instalan sin rellenar: el peaje de despliegue falla hasta que los completes.
- Windows y monorepos no se han probado.

## Desarrollo

`harness/` es la fuente del arnés; las copias de los proyectos se generan y no se editan a mano. `sh scripts/verify.sh` comprueba reglas del repo y tests y, si el repo vive dentro del árbol que lo consume, que `node scripts/sync.mjs --check` coincida (si no, sale NOT RUN). Reglas para agentes que trabajen en este repo: `AGENTS.md`.

## Licencia y fuentes

MIT, ver `LICENSE`. Las ideas tomadas de terceros (repos, vídeos, charlas y artículos), con su fuente y licencia, están en `NOTICES.md`.
