# Decisiones del equipo

Lo que el equipo ha decidido sobre el juego después de escribir [`PLAN.md`](PLAN.md). **Si este archivo y el plan se contradicen, manda este archivo**, hasta que el plan se actualice.

Cada punto lleva su estado:

- ✅ **Decidido**: se implementa así.
- 💡 **Propuesta**: es la opción recomendada, pero el equipo aún no la ha validado. Se puede implementar dejando las constantes fáciles de cambiar.
- ⏳ **Pendiente**: no está decidido. No lo implementes sin preguntar.

---

## 1. Qué es el juego

- ✅ **El jugador no tiene un rol definido.** Es alguien que toma decisiones sobre la ciudad, sin ser concejal, mediador ni vecino concreto. Las opciones se redactan como decisiones de ciudad ("Limitar el horario de las terrazas"), no en primera persona de un cargo.
- ✅ **No hay ganadores ni perdedores.** Es un juego para reflexionar. No hay puntuación final, ranking ni estrellas. El resumen final explica a quién ha beneficiado y a quién ha perjudicado cada decisión, sin juzgar.

## 2. Situaciones y partida

- ✅ **No hay texto libre.** El jugador solo elige entre las opciones predefinidas de cada situación. Ni la app ni `POST /api/decision` deben ofrecer una propuesta escrita por el jugador. *Hecho: la app solo muestra las opciones y `POST /api/decision` responde 400 a una `resposta` escrita.*
- ✅ **Las situaciones están en una biblioteca:** [`content/hackeps_50_situacions.json`](../content/hackeps_50_situacions.json), escrita por Eloi. Tiene 50 situaciones, con 3 opciones cada una.
  - Cada opción tiene un texto (`accio`), un impacto de −2 a +2 **por perfil** (`impactes`) y una consecuencia escrita (`consequencia`).
  - La IA no genera situaciones durante la partida.
- ✅ **El backend lee la biblioteca con un conversor** que la traduce al formato del motor. `content/partida.json` dice qué situaciones se juegan. *Hecho:* [`backend/src/content/library.ts`](../backend/src/content/library.ts). Sustituye a `content/scenarios/`, que ya no existe. Ahora se juegan la 2 y la 16.
- ✅ **Las situaciones se clasifican por categorías.** La biblioteca tiene 10, con 5 situaciones cada una:
  - Soroll i descans
  - Neteja i medi ambient
  - Mobilitat
  - Accessibilitat
  - Seguretat i perspectiva de gènere
  - Ús de l'espai públic
  - Inclusió i diversitat
  - Diversitat generacional
  - Mediació i resolució de conflictes
  - Gestió urbana i sostenibilitat
  - ⏳ **Cómo se usan las categorías en la partida:**
    - cada ronda es una categoría;
    - el jugador elige con qué categoría jugar;
    - o las rondas mezclan categorías y la categoría solo sirve para organizar la biblioteca y para el resumen final.
- ✅ **El jugador no ve el efecto de una opción antes de elegirla.** Lo descubre al ver las reacciones. La única excepción es el coste (punto 6).
- ⏳ **Cuántas situaciones tiene una partida.** Lo fija `content/partida.json`.
- 💡 **Al principio las situaciones son independientes entre sí.** Se ha hablado de un árbol de decisiones, en el que una opción decide la situación siguiente, pero está aparcado.

## 3. Perfiles

- ✅ **Los identificadores de los perfiles son los de [`content/profiles.json`](../content/profiles.json):** `veina`, `jove`, `comerciant`, `gran` y `mobilitatReduida`. Todo el contenido (biblioteca, prompts, ejemplos) usa estos mismos identificadores.
- Cada perfil tiene un peso de 0 a 3 para cada indicador: cuánto le importa.

## 4. Papel de la IA

- ✅ **La IA interpreta la opción elegida y decide cómo afecta a los indicadores y a cada perfil.** Este es el uso real de la IA que exige el reto.

| Qué | Quién |
| --- | --- |
| Situaciones, opciones e impactos de referencia por perfil | Biblioteca (`content/`), escrita por el equipo |
| Impacto en cada indicador (−2…+2) | IA |
| Ajuste por perfil (−1, 0, +1) | IA |
| Satisfacción de cada perfil y convivencia | Código (punto 5) |
| Qué pasa en la plaza y la opinión de cada personaje | IA, con la voz del perfil |
| Respuesta si la IA falla o tarda más de 12 s | Reserva (`source: "reserva"`) |

- La IA se configura en `backend/.env`. Se puede usar Anthropic o cualquier API compatible con OpenAI: Gemini, Groq, OpenRouter u Ollama. Las instrucciones están en `backend/.env.example`, y cómo funciona la capa de IA y qué falta, en [`IA.md`](IA.md).
- ⏳ **Cómo usa la IA los impactos por perfil de la biblioteca:** si son solo una referencia, si limitan lo que puede decidir la IA o si se usan en la respuesta de reserva. El conversor ya está hecho: valida los impactos y las consecuencias, pero todavía no los usa. Las opciones están en [`IA.md`](IA.md), sección 6.
- ⏳ **Proveedor y modelo que usaremos en la demo, y quién pone la clave.**

## 5. Números

Están implementados en [`backend/src/engine/`](../backend/src/engine/). Todas las constantes están en [`constants.ts`](../backend/src/engine/constants.ts) para poder calibrarlas.

- ✅ **Indicadores:** `descans`, `accessibilitat`, `economia`, `vidaSocial` y `espaiCuidat`, más la `convivencia`, que calcula el código. Van de 0 a 100 y empiezan en 50. Cada punto de impacto mueve 5 puntos el indicador.
- ✅ **Satisfacción de cada perfil:** va de 0 a 100 y empieza en 50. En cada decisión cambia:

```text
Δsatisfacció = Σ(pes × impacte) × 5 + ajust de la IA × 5
```

- ✅ **Convivencia:** la fórmula de Eudald.

```text
convivència = mitjana de les satisfaccions − ½ × desviació típica − 10 per cada perfil per sota de 25
```

Baja si los perfiles quedan muy desiguales y, sobre todo, si alguno queda muy descontento.

- ⏳ **Acumulación.** El equipo decidió que la satisfacción se acumula "pero no de forma estricta". Ahora el código la acumula de forma estricta: cada decisión suma sobre la anterior. Hay que decidir si se deja así o si se añade un factor de olvido para que lo antiguo pese menos.

## 6. Costes

- ✅ **Habrá una variable de costes.** Todavía no está implementada ni existe en la biblioteca.
- 💡 **Funcionará como un presupuesto municipal** limitado para toda la partida, que se muestra aparte de los indicadores, como un monedero.
- 💡 **Cada opción tiene un coste fijo** en la biblioteca (campo `cost`: positivo si gasta, negativo si ingresa). Lo decide el equipo, no la IA. Es lo único que el jugador ve antes de elegir.
- 💡 **Norma para el contenido:** las opciones baratas o que ingresan dinero (multas, tasas, prohibiciones) suelen perjudicar a alguien. Las caras suelen ser más equilibradas.
- 💡 **Si no queda presupuesto,** las opciones que no se pueden pagar aparecen bloqueadas.
- ⏳ **Unidades** (euros redondeados o puntos) y **presupuesto inicial** (`pressupostInicial`).

## 7. Pendiente de decidir

- ⏳ Cómo se usan las categorías en la partida (punto 2).
- ⏳ Cuántas situaciones tiene una partida (punto 2).
- ⏳ Cómo usa la IA los impactos de la biblioteca (punto 4).
- ⏳ Acumulación estricta o con olvido (punto 5).
- ⏳ Unidades y presupuesto inicial de los costes (punto 6).
- ⏳ Proveedor y modelo de IA para la demo, y quién pone la clave.
- ⏳ Quién hace qué dentro del equipo.
- ⏳ Si se trabaja con ramas y pull requests o directamente en `main`.
- ⏳ Dónde se hace la demo y si el backend se despliega o se queda en local.

## 8. Qué cambia respecto a `PLAN.md`

| `PLAN.md` | Ahora |
| --- | --- |
| Cada situación tiene 3 opciones o una propuesta libre | Solo opciones predefinidas; no hay texto libre |
| Dos situaciones: `soroll-placa` y `terrassa-vorera` | Biblioteca de 50 situaciones en 10 categorías; `partida.json` elige cuáles se juegan |
| Impactos de referencia por indicador | La biblioteca da impactos por perfil y el backend los convierte |
| 4 indicadores | 5 indicadores más la convivencia |
| La satisfacción va de −3 a +3 | La satisfacción va de 0 a 100 y empieza en 50 |
| La convivencia solo se describe con palabras | Fórmula de Eudald (punto 5) |
| No hay costes | Presupuesto y coste por opción (punto 6, pendiente de implementar) |
