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

## 2. Estructura de la partida

- ✅ **La partida tiene rondas fijas.** Cada ronda tiene varias preguntas, cada pregunta tiene varias opciones, y cada opción tiene su impacto.
  - ⏳ El número de rondas, de preguntas por ronda y de opciones por pregunta. Debe salir de la duración que queramos para una partida.
- ✅ **Las preguntas y las opciones están guardadas en una biblioteca** dentro de `content/`. No las genera la IA durante la partida.
- ✅ **Las preguntas de la biblioteca se clasifican por categorías.** Cada pregunta lleva un campo `categoria`.
  - 💡 **Categorías,** sacadas de los temas que cita el reto: `soroll`, `neteja`, `mobilitat`, `accessibilitat`, `seguretat`, `inclusio` y `espai-public` (ocupación de la calle: terrazas, plazas, bancos…). Se guardan en un archivo propio, por ejemplo `content/categories.json`, con nombre y emoji, igual que los indicadores.
  - 💡 **Cada pregunta tiene una sola categoría,** la principal, aunque toque varios temas. Así la clasificación es simple.
  - ⏳ **Cómo se usan las categorías en la partida:**
    - cada ronda es una categoría;
    - el jugador elige con qué categoría jugar;
    - o las rondas mezclan preguntas de varias categorías y la categoría solo sirve para organizar la biblioteca y para el resumen final ("has decidido mucho sobre ruido y nada sobre accesibilidad").
  - ⏳ **Cuántas preguntas hay como mínimo por categoría.**
- ✅ **No hay propuesta libre de momento.** El jugador solo elige entre opciones predefinidas. Esto sustituye al "escribe tu propuesta" de `PLAN.md`.
- ✅ **El jugador no ve el efecto de una opción antes de elegirla.** Lo descubre al ver las reacciones. La única excepción es el coste (punto 5).
- 💡 **Al principio las preguntas son independientes entre sí.** Más adelante, una opción podrá "marcar" algo que cambie una pregunta o una reacción posterior.

## 3. Papel de la IA

- ✅ **La IA interpreta la opción elegida y decide cómo afecta a cada indicador y a cada perfil.** Este es el uso real de la IA que exige el reto.

Reparto de quién decide cada cosa:

| Qué | Quién | Estado |
| --- | --- | --- |
| Preguntas, opciones y costes | Biblioteca (`content/`) | ✅ |
| Impacto en cada indicador (−2…+2) | IA | ✅ |
| Satisfacción de cada perfil | Código, con los pesos del perfil (punto 4) | 💡 |
| Matiz por perfil (−1, 0, +1) con justificación | IA | 💡 |
| Convivencia y acumulación | Código (punto 4) | 💡 |
| Texto de la reacción de cada perfil | IA, con la voz del perfil | 💡 |
| Análisis final de la partida | IA, como mediador | 💡 |

- 💡 **La IA va anclada a la referencia:** cada opción de la biblioteca tiene unos impactos de referencia, y la IA solo puede alejarse de ellos ±1. Así la misma opción no da resultados opuestos en dos partidas, y la IA puede tener en cuenta lo que ya ha pasado.
- 💡 **Habrá respuestas de reserva:** si la IA falla o tarda demasiado, se usan los impactos de referencia y unas reacciones guardadas en la biblioteca. Cada respuesta indica si viene de la IA o de la reserva.
- ⏳ **Proveedor, modelo, clave y quién la paga.** Se gestionará más adelante.

## 4. Números

Todas las constantes de este apartado son 💡 propuestas. Deben estar en un solo sitio y ser fáciles de ajustar.

### Satisfacción de un perfil en una decisión

```text
satisfacció = 3 × Σ(pes × impacte) ÷ Σ(|pes| × 2)
```

Se redondea, se le suma el matiz de la IA (−1…+1) y se limita a −3…+3. Dividir por el máximo posible del perfil evita que casi todo acabe en ±3.

Ejemplo con la veïna (pesos: descans 2, accessibilitat 0,5, economia 0) y una opción que da descans +2: 3 × 4 ÷ 5 = 2,4 → **2**.

### Convivencia

```text
Δconvivència = 3 × mitjana de les satisfaccions + 2 × satisfacció mínima
```

Combina "a la mayoría le va bien" con "nadie queda muy atrás". Si cuatro perfiles quedan a +3 y uno a −3, la convivencia baja un poco (−0,6 ≈ −1).

### Acumulación entre decisiones

- ✅ **La satisfacción se acumula, pero no de forma estricta.**
- 💡 **Fórmula, con memoria que se desvanece:**

```text
satisfacció acumulada = 0,7 × anterior + satisfacció d'aquesta decisió   (limitada a −3…+3)
```

Lo reciente pesa más y lo antiguo se va olvidando.

### Indicadores

Siguen como en `PLAN.md`: descans, accessibilitat, economia y convivència, de 0 a 100 y empezando en 50. Cada punto de impacto mueve 5 puntos el indicador.

- ⏳ Revisar el multiplicador ×5 cuando se sepa cuántas decisiones tiene una partida.

## 5. Costes

- ✅ **Habrá una variable de costes.**
- 💡 **Funcionará como un presupuesto municipal** limitado para toda la partida, que se muestra aparte de los indicadores, como un monedero.
- 💡 **Cada opción tiene un coste fijo** en la biblioteca (campo `cost`: positivo si gasta, negativo si ingresa). Lo decide el equipo, no la IA. Es lo único que el jugador ve antes de elegir.
- 💡 **Norma para el contenido:** las opciones baratas o que ingresan dinero (multas, tasas, prohibiciones) suelen perjudicar a alguien. Las caras suelen ser más equilibradas.
- 💡 **Si no queda presupuesto,** las opciones que no se pueden pagar aparecen bloqueadas.
- 💡 **El mediador comenta el gasto en el resumen final.** La IA también puede mencionarlo en las reacciones, pero eso no cambia los números.
- ⏳ **Unidades:** euros redondeados o puntos.
- ⏳ **Presupuesto inicial** (campo `pressupostInicial`).

## 6. Pendiente de decidir

- ⏳ Cómo se usan las categorías en la partida (punto 2).
- ⏳ Proveedor y modelo de IA, y quién pone la clave.
- ⏳ Quién hace qué dentro del equipo.
- ⏳ Si se trabaja con ramas y pull requests o directamente en `main`.
- ⏳ Dónde se hace la demo y si el backend se despliega o se queda en local.

## 7. Qué cambia respecto a `PLAN.md`

| `PLAN.md` | Ahora |
| --- | --- |
| Cada situación tiene 3 opciones o una propuesta libre | Rondas con varias preguntas y opciones predefinidas; sin propuesta libre |
| Dos situaciones, una decisión cada una | Número de rondas y preguntas por decidir |
| Las situaciones no tienen categoría | Cada pregunta tiene una categoría (ruido, limpieza, movilidad…) |
| La satisfacción base no tiene fórmula de normalización | Fórmula normalizada (punto 4) |
| La convivencia solo se describe con palabras | Fórmula concreta (punto 4) |
| No hay costes | Presupuesto y coste por opción (punto 5) |
