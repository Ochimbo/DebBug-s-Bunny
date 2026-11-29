# Kiara

## En curso

- **Frontend**, en la rama `kiara/frontend`. Pendiente de repartir las pantallas con Eudald, que también tiene `frontend/src/` en curso por el árbol de decisiones.

## Hecho

- **Ajustes de interfaz**: en la pantalla 4 del tutorial, los siete indicadores se ven en una columna en el móvil, con iconos ampliados y sus descripciones en la misma vista; en ordenador se muestran en tres columnas y «Convivència» queda centrada en la última fila. En los resultados de ordenador se muestra la satisfacción actual y sus valores anterior y posterior; en el móvil se ocultan los nombres bajo los iconos de la barra de indicadores. Archivos: `frontend/src/screens/IniciScreen.tsx`, `frontend/src/components/ReactionCard.tsx` y `frontend/src/components/BarraIndicadors.tsx`.
- **Tipografía y satisfacción web**: en las tarjetas de resultados web solo se muestra el cambio de satisfacción entre paréntesis. La etiqueta del bar en la ilustración usa `tipus.titol2`; la prueba de tema también detecta tamaños y familias tipográficas escritos directamente, incluidos atributos SVG. Archivos: `frontend/src/components/ReactionCard.tsx`, `frontend/src/components/FonsPlaca.tsx` y `frontend/src/theme.test.ts`.
- **Fondo animado de la Plaça de Sant Joan** (`frontend/src/components/FonsPlaca.tsx`):
  - qué se ve: la plaza vista desde arriba con la perspectiva de la foto de referencia, el cartel del bar de la Carme bajo la escalera y los cinco personajes paseando;
  - dónde sale: solo en la intro (portada, créditos y carrusel), en el tutorial «Com es juga» del menú y en las pantallas de carga (`PantallaCarrega` y `Carregant`), con el envoltorio `AmbPlaca`. El resto de pantallas mantienen el fondo liso y la silueta `Horitzo`;
  - legibilidad: un velo del color de fondo al 72 % (`VEL_FONS`) mantiene legible el texto;
  - colores: tiene versión de día y de noche, y todos sus colores están en `theme.ts` (`escenaPlaca`);
  - accesibilidad: si el sistema pide reducir el movimiento, los personajes se quedan quietos;
  - qué se quita: la silueta `Horitzo` de la portada y de las pantallas de carga, porque ya está la plaza.
- **Cara de los personajes según su satisfacción** (`estatAnim` en `frontend/src/game/format.ts`):
  - estados: por debajo de 40, boca hacia abajo; de 40 a 59, boca recta; de 60 hacia arriba, sonrisa;
  - dónde se ve: en todos los retratos (fichas, menú «Els personatges», reacciones, resumen, carga del balance y pantalla final) y en los personajes que pasean por la plaza;
  - de dónde sale: `Joc` guarda la satisfacción de la última decisión en `EstatPlaca.satisfaccio`.
- **Ficha del vecino creado** (`ProfileCard`): muestra lo mismo que la de los demás vecinos (descripción corta, hasta 4 necesidades y 4 molestias, y horario). El resto va en un desplegable «Més sobre…»: el final de la descripción, personalidad, intereses, prioridades, espacio público y conflictos.
- **Laboratorio de ideas** (`frontend/src/screens/SimuladorScreen.tsx`): el título «Prova la teva idea» usa la misma bombeta que la tarjeta «La teva idea» (insignia redonda con el icono) en lugar del emoji 💡.
- **Presentación de 3 minutos** en [`docs/presentacio/`](../presentacio/), para hacerla mientras se juega la demo en directo: 6 diapositivas en catalán (portada, el reto, cómo se juega, la IA, una plaza viva y para todos, gracias). Hay dos versiones con el mismo contenido: `la-placa.pptx` (transiciones, entradas animadas automáticas y el guion con los tiempos en las notas) y `la-placa.html` (se abre en el navegador, con las mismas animaciones, notas con la tecla N, cronómetro y pantalla completa).
- **Icono de la app** (`frontend/assets/`): el rosetón de la convivencia de la portada, sobre fondo marrón madera (`#6B432E`, el de la puerta de la iglesia en el fondo de la plaza) y «lleno» hasta dos tercios como los indicadores (arriba piedra, abajo tinta). Hay icono de iOS/Expo, icono adaptativo de Android (fondo, primer plano y monocromo), favicon de la web y splash. En `app.json`, el fondo del icono adaptativo pasa a `#6B432E`.
- **Vídeos de demo** en [`docs/demo/`](../demo/): una partida real grabada en ordenador (1920 × 1080) y en móvil (vertical), de la portada hasta la segunda situación en modo oscuro, y un tercer vídeo con las dos pantallas a la vez en la plantilla de las capturas.
- **Capturas de la app** en [`docs/captures/`](../captures/): las cuatro pantallas principales (intro, vecinos, situación y reacciones), cada una en una imagen horizontal con la versión de ordenador en una ventana de navegador y la de móvil en un teléfono.
- **Conversación de los vecinos en el móvil** (`frontend/src/components/ConversaReaccions.tsx`): en el móvil, «Què en diuen» se ve como un diálogo con bocadillos. Cada vecino sale con su retrato pequeño y un bocadillo con cola, alternando izquierda y derecha y color. Lo que no es diálogo (el motivo) va como una nota: barra lateral y cursiva. Los bocadillos aparecen por turnos, salvo si el sistema pide reducir el movimiento. En ordenador no cambia. El gancho de «reducir el movimiento», que estaba copiado en tres componentes, ahora está en `frontend/src/senseMoviment.ts`.

- **Frontend** (commits del 28/11, integrados en `main` con el PR #6):
  - estilo visual de Lleida en la app e indicadores animados (`e402cf4`);
  - versión básica de la pantalla de resultados (`047d21b`);
  - intro con el logo, pantallas de carga y estilo de la pantalla final (`6143ca6`);
  - paleta de colores y tipografía centralizadas en el tema (`b7b014a`);
  - modo oscuro, menú y página de indicadores en la intro (`3e9572e`);
  - modo claro por defecto, preferencia guardada y estilo de la propuesta libre (`a11ada0`);
  - versión para ordenador de las pantallas (`b50ba84` y `442edaa`).
- Estructura inicial de carpetas del repositorio (`frontend/`, `backend/`, `content/`, `docs/`).
- `README.md` del proyecto, en catalán.
- Carpeta `docs/equip/` para coordinar al equipo, y `AGENTS.md` / `CLAUDE.md` para que las IAs la lean antes de programar.
- [`docs/DECISIONS.md`](../DECISIONS.md): decisiones del equipo sobre el juego (rondas, papel de la IA, fórmulas, costes) y qué cambia respecto a `PLAN.md`. `AGENTS.md` pide leerlo antes de implementar.
- Puesta al día de la documentación con el código actual: `DECISIONS.md` (sin texto libre, biblioteca de situaciones, identificadores de perfil, fórmulas de Eudald), `README.md` (stack Expo + Express) y un aviso en `PLAN.md`. Identificadores de perfil de `hackeps_50_situacions.json` cambiados a los de `profiles.json` (`gran`, `mobilitatReduida`).
- **Primera prueba con una IA real: Google Gemini** (`gemini-flash-lite-latest`, plan gratuito).
  - Funciona: unos 5 s por decisión, buen catalán y voces de los perfiles reconocibles.
  - Configuración en `backend/.env`: `AI_PROVIDER=openai`, `AI_MODEL=gemini-flash-lite-latest` y `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`. **El equipo usa mi clave**: la paso por mensaje privado y nunca se sube al repo.
  - Para calibrar:
    - mantener las cosas como están deja todos los ajustes a 0, aunque los perfiles opinen distinto;
    - una sola decisión puede mover ±30 la satisfacción y bajar la convivencia de 50 a 25;
    - a veces el motivo dice «no le afecta» y aun así el perfil pierde puntos, por sus pesos.

## Archivos y carpetas que toco

- `README.md`
- `docs/`
- `frontend/` (en la rama `kiara/frontend`)

## Necesito de otros

- **Eudald**: repartir el frontend para no pisarnos. Propuesta: tú la lógica y los datos de las pantallas del árbol (`frontend/src/api/`, `frontend/src/game/`); yo el diseño visual, los componentes, la pantalla de inicio y la accesibilidad.
- **Todo el equipo**: validar las propuestas 💡 de `DECISIONS.md`.
