# Voz y tono: cómo escribir secciones que el asistente pueda cumplir

Leé esto **antes de proponer** cualquier cambio de voz y tono (`update_voice_tone`). El workflow, las
keys y el gate por plan están en `flow-editing.md` §6. Acá está lo que hace falta para que el texto
nuevo funcione: qué sección llega a qué parte del asistente, qué reglas del sistema le ganan al
texto del bot y qué patrones de redacción se rompen.

Todo esto es **interno**: al usuario no le hables de agentes, keys ni prompts. Decile qué va a
cambiar en las respuestas ("deja de disculparse en cada mensaje", "se presenta aunque antes haya
escrito un asesor").

El caso que originó esta guía: un bot cuya configuración pedía disculparse y presentarse en cada
derivación, y que "después de derivar no siga conversando". Fuera de horario, el cliente siguió
escribiendo (quejas, "?"). El asistente repitió la disculpa, la presentación y la derivación en seis
mensajes seguidos. Ninguna sección se podía cumplir tal como estaba escrita.

---

## 1. Primero: qué parte del asistente contestó

No todas las secciones llegan a todas las respuestas. Si querés corregir una respuesta concreta,
primero ubicá qué parte del asistente la escribió (por la conversación: ¿estaba eligiendo menú?,
¿derivando?, ¿entregando un documento?) y editá la sección que esa parte recibe.

| Parte del asistente | Cuándo contesta | Secciones que recibe |
|---|---|---|
| Conversación general (elige el menú) | Cuando todavía no está claro qué necesita el cliente | `identidad`, `saludoInicial` (solo en el primer mensaje), `contextoGeneralVozTono`, `casosSensibles`, `glosarioConversacionalBase`. **No** recibe `fueraDeHorario`. |
| Derivar a una persona, **en horario** | Menú de hablar con una persona, o cuando el asistente deriva | `identidad`, `saludoInicial` (primer mensaje), **`hablarConAgente`**, `contextoGeneralVozTono`, `casosSensibles` |
| Derivar a una persona, **fuera de horario** | Igual, fuera del horario de atención | `identidad`, `saludoInicial` (primer mensaje), **`fueraDeHorario`** (en lugar de `hablarConAgente`), `contextoGeneralVozTono`, `casosSensibles` |
| Menús guiados (recolectan datos) | Mientras pide datos de un trámite | `identidad`, `saludoInicial` (primer mensaje), `contextoGeneralVozTono`, `casosSensibles` |
| Cierre de un menú guiado | Al terminar de juntar los datos | `identidad` + `cierreGuiadoEnHorario` en horario; fuera de horario, el cierre arma el aviso con `fueraDeHorario` |
| Póliza / cupón | Pedido y entrega de documentos | `identidad`, `saludoInicial` (primer mensaje), `contextoGeneralVozTono`; al entregar, `cierrePolizaExitoso` / `cierreCuponExitoso` |
| Cierre de la conversación | Cuando el asistente da por terminada la gestión | `identidad` + `despedidaFinal` (si el cliente se despide) o `preguntaAntesDeCerrar`. |
| Agente de ventas (cotizaciones) | Durante una cotización | `identidad`, `saludoInicial` (primer mensaje), `contextoGeneralVozTono` y, fuera de horario, `fueraDeHorario` para el aviso de derivación |
| Cuándo no responder | Antes de cada respuesta, para decidir si el asistente calla | Solo `cuandoNoResponder` |

Consecuencias prácticas:
- **`hablarConAgente` y `fueraDeHorario` nunca llegan juntas.** Una regla de derivación que tiene que
  valer siempre va en las dos, escrita igual.
- **Lo que pongas solo en `fueraDeHorario` no llega a la conversación general.** Si la conversación
  general tiene que mencionar el horario, eso va en `saludoInicial` o en `contextoGeneralVozTono`.
- **`contextoGeneralVozTono` llega a casi todo.** Es el lugar para las reglas transversales, pero
  cualquier contradicción con otra sección aparece en todas las respuestas.
- **`saludoInicial` solo llega en el primer mensaje del asistente** en la conversación. No sirve para
  reglas que tengan que valer en el resto de la conversación.

## 2. Reglas del sistema que el texto del bot no puede pisar

Si una sección pide algo de esta lista, el asistente no lo va a cumplir, o va a cumplir una mitad y
romper otra. No las escribas; usá la alternativa.

| El texto del bot pide… | Qué pasa en realidad | Escribilo así |
|---|---|---|
| "Después de derivar, no sigas respondiendo" / "dejá de intervenir" | El asistente **siempre** contesta cuando le toca. Una regla del sistema prohíbe la respuesta vacía y le gana a la voz y tono. Termina repitiendo el mensaje de derivación. | "Si ya informaste la derivación y el cliente vuelve a escribir, contestá en una o dos líneas a lo que dijo, sin repetir la disculpa, la presentación ni la derivación." |
| "No respondas a quejas / a '?' / a insistencias" en `cuandoNoResponder` | La parte que decide callar responde **siempre** ante una pregunta, un pedido, un dato nuevo, un archivo, una queja, una urgencia, un pedido de hablar con alguien, un saludo suelto, "¿estás?" o "?". La regla del bot solo agrega casos de silencio, no puede quitar estos. Ante la duda, responde. | Usá `cuandoNoResponder` solo para agradecimientos, despedidas, "ok" y emojis sueltos. Para los demás casos, definí **qué** contestar (ver fila anterior). |
| "No hagas preguntas de aclaración" (para todo el bot) | Cuando el pedido puede ir a varios menús, la conversación general **tiene que** hacer una pregunta para elegir el menú. Esto no se cambia desde la voz y tono. | No lo prometas. Las descripciones de los menús las genera Andes al publicar y no se editan, así que esa pregunta tampoco se evita desde la configuración. La regla de no repreguntar sí aplica a los demás momentos. |
| "Anunciá que lo derivás" en la conversación general | La conversación general tiene prohibido anunciar derivaciones: eso lo hace la derivación. | Poné el texto de derivación en `hablarConAgente` y `fueraDeHorario`. |
| "Decí 'te derivo a…'" | El sistema prohíbe esa expresión. | "Dejo tu consulta para que una persona del equipo la retome…" |
| Un dato duro (teléfono, link, plazo, monto) que no está en los menús ni en la voz y tono | El asistente solo escribe datos que estén en su contexto. | Si el dato tiene que salir, escribilo textual en la sección (por ejemplo, el link de autogestión validado de cada compañía). |

## 3. Horario de atención: dónde se sabe si es horario

- El sistema calcula si en ese momento es horario de atención, con la grilla del bot y la hora exacta,
  y se lo informa al asistente en: la **conversación general**, la **derivación**, el **cierre de la
  conversación** (`preguntaAntesDeCerrar`, `despedidaFinal`) y el **primer mensaje de cualquier
  menú** (donde se aplica el saludo).
- Por eso las reglas pueden decir "si es fuera de horario, avisalo" o "usá el estado de horario que
  te indica el sistema" en `saludoInicial`, `contextoGeneralVozTono` o `preguntaAntesDeCerrar`.
- **A mitad de un menú guiado, de póliza o de cupón** no recibe ese estado: no condiciones al
  horario reglas de esos momentos.
- El asistente también ve una hora **sin minutos** ("Hora actual: 16 hs"). No escribas reglas que
  le pidan calcular el horario con esa hora: a las 16:10 diría "16 hs" y no sabría que ya cerró.

Qué hacer:
- **No copies la grilla de horarios en la voz y tono.** Queda desactualizada si el bot cambia su
  horario. La grilla se configura en el bot y el estado ya llega calculado.
- Si la regla no necesita el horario, sacá la condición. Lo más robusto es una frase que sirva en los
  dos casos ("una persona del equipo la retoma por este chat").

## 4. Patrones de redacción que fallan

| Patrón | Problema | Reescritura |
|---|---|---|
| "Disculpate y presentate **al derivar**" | Se aplica a **cada** mensaje que escribe la derivación, aunque el cliente siga escribiendo. | "Disculpate y presentate solo la **primera vez** que informás la derivación en la conversación." |
| "Aclarale **nuevamente** que sos…" | Lo repite en cada mensaje. | "Si ya te presentaste en esta conversación, no lo repitas salvo que te pregunten quién sos." |
| "Siempre que **inicies** una conversación, presentate" | Si antes escribió un asesor o salió una plantilla, el asistente considera que la conversación ya empezó y no se presenta. | "Presentate en tu primer mensaje de la conversación, aunque antes haya escrito un asesor o se haya enviado una plantilla." |
| "Derivá **después de una única aclaración**" en una sección y "**no hagas** preguntas de aclaración" en otra | Contradicción: el asistente elige una al azar según qué sección pese más en ese momento. | Una sola regla, igual en todas las secciones donde aparezca. |
| Texto de referencia para fuera de horario dentro de `hablarConAgente` | `hablarConAgente` solo llega en horario; el ejemplo no se usa o se copia en horario. | Ejemplos de fuera de horario, en `fueraDeHorario`. |
| "Nunca…", "siempre…" sin excepción para siniestros, bajas, etc. | Choca con `casosSensibles` u otra sección que sí pide hacerlo. | Nombrá la excepción en las dos secciones ("salvo en siniestros, donde…"). |
| Ejemplo textual largo | El asistente lo copia literal en cada mensaje. | Ejemplo corto + "adaptalo con tus palabras". |

## 5. Coherencia entre secciones (antes de proponer)

Una misma regla suele vivir en varias secciones: derivación (`hablarConAgente`, `fueraDeHorario`,
`preguntaAntesDeCerrar`, `contextoGeneralVozTono`), presentación (`identidad`, `saludoInicial`,
`fueraDeHorario`, `hablarConAgente`) y repreguntas (`contextoGeneralVozTono`, `hablarConAgente`,
`fueraDeHorario`, `casosSensibles`).

1. Leé **todas** las secciones con `get_voice_tone`, no solo la que vas a cambiar.
2. Buscá la regla que tocás en las demás. Si aparece, proponé el mismo cambio en todas, o sacala de
   las que sobran y dejala en una.
3. Para cada regla condicionada ("en horario", "al derivar", "al inicio"), preguntate: ¿la parte del
   asistente que recibe esta sección sabe si se cumple la condición? (§1 y §3).
4. Para cada "no respondas / dejá de intervenir": reescribilo como "qué contestar" (§2).
5. Para cada "siempre / en cada…": ¿se puede repetir en mensajes seguidos? Si no, "solo la primera vez".

## 6. Cuándo la solución no es la voz y tono

- **El asistente pregunta de más antes de derivar o cae en el menú equivocado.** Pasa cuando un
  pedido encaja en dos menús: la conversación general tiene que preguntar para elegir. No es el tono,
  y las descripciones de los menús tampoco se tocan: las genera Andes al publicar. Decíselo al
  usuario en lenguaje simple como algo que hoy no se configura.
- **El asistente no sabe de qué se habló antes** (una plantilla, una nota del asesor): eso viene del
  historial y del CRM, no de la voz y tono. No lo arregles agregando reglas.
- **Que el asistente no conteste nada en ciertos casos** más allá de agradecimientos y despedidas:
  hoy no es configurable. Decíselo al usuario en lenguaje simple y proponé lo que sí se puede ("que
  conteste en una línea sin repetir la derivación").

## 7. Cómo presentar la propuesta (GATE 1)

Por cada sección que cambia, mostrá:
- **Qué hace hoy** (con un ejemplo de la conversación, si lo hay).
- **Qué va a cambiar** en las respuestas.
- **El texto nuevo completo**, no solo el fragmento.
- **Qué secciones tocaste a la vez** por coherencia (§5).
- **Lo que no se arregla desde acá**, si aplica (§2 y §6), en una línea y sin jerga.

Después de publicar, sugerí probarlo en el simulador con el mismo caso que motivó el cambio,
incluido el horario (por ejemplo, escribir unos minutos después del cierre).
