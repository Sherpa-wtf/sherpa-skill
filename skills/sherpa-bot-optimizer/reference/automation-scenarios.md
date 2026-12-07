# Escenarios de automatización — guías por tipo de proceso

Siete escenarios frecuentes de una corredora de seguros, para usar dentro del procedimiento de
`reference/automations.md` (paso 4, "diseñar y estimar"). Cada uno dice qué leer, qué borrador
proponer, qué números mostrar y dónde decide el usuario. **Son guías, no recetas**: los nombres de
etapas, bandejas y plantillas son de cada cuenta, y todo vale solo **si el catálogo de la cuenta lo
ofrece** (`get_automation_catalog`; en una plantilla de regla de `get_automation_template` podés ver
la forma exacta de cada paso). No inventes disparadores, condiciones ni pasos: si no está, decilo y
ofrecé lo más cercano.

## Qué se puede armar (referencia interna)

Las reglas se disparan por lo que le pasa a **la tarea** (un trabajo del tablero) o por **su fecha de vencimiento**; no hay disparadores por otras fechas del calendario (por ejemplo la de una póliza que no esté en la tarea).

| Disparador (tipo) | Cuándo se cumple |
|---|---|
| `stage_changed` | La tarea cambia de etapa (con etapa de origen y de destino opcionales) |
| `stage_duration` | La tarea lleva un tiempo (minutos, horas, días o días hábiles) en una etapa |
| `stage_threshold` | En una etapa se acumulan N tareas. **Solo admite avisos internos** (aviso en el CRM o por correo), no actúa sobre una tarea |
| `task_created` / `task_closed` / `assignee_changed` | Se crea, se cierra (con un resultado opcional) o cambia de responsable |
| `no_reply` | El cliente no respondió en un tiempo (hasta 168 horas = 7 días) |
| `task_due_approaching` | Faltan N días (0 a 90) para el vencimiento de la tarea, con etapa opcional. Una sola vez por tarea y fecha; solo tareas abiertas, con fecha y no vencidas. WhatsApp solo inmediato |
| `customer_replied` | El cliente respondió (puede cortar las esperas de otras reglas de la tarea) |
| `label_added` | La conversación de origen recibe una etiqueta |
| `inspection_step_duration` | La tarea lleva un tiempo en un paso de la inspección (datos, documentos, fotos del vehículo o pago). Solo existe en tableros con la etapa de inspección en curso (el de ventas) |

Condiciones típicas (según catálogo): sin respuesta, misma etapa, no resuelta, bandeja, etiqueta,
responsable, quién movió, prioridad, y señales de la conversación (el cliente se niega, objeta
precio o cobertura, o pide que lo contacten más adelante).

Pasos típicos (según catálogo; son tipos de paso de una regla, no tools del servidor, por eso los
describo en palabras): agregar o quitar etiqueta, aviso
en el CRM, correo interno, **WhatsApp con plantilla aprobada** (inmediato o planificado a la hora del
plan del día), asignar (a una persona o según la regla de asignación de la cuenta), mover de etapa,
recordatorio (con días, hora y texto), nota privada, cambiar prioridad, esperar, bifurcar (si / si
no), **crear una tarea** (paso create_task: título, responsable, etapa, prioridad, vencimiento en días,
descripción), enviar a una URL (webhook) y terminar (parar, cerrar la tarea, pasar a una persona o
devolver al asistente).

Combinaciones que el CRM rechaza (evitalas al armar; el motivo viene en castellano):
- Una misma regla usa WhatsApp **inmediato** o **planificado**, no los dos.
- Una espera en minutos no se combina con un WhatsApp planificado (usá horas o días).
- Un WhatsApp planificado no entra dentro de una bifurcación.
- El disparador por acumulación solo admite avisos internos.
- Con el disparador de tarea cerrada no se puede mover, asignar, poner recordatorio ni cambiar prioridad.
  Lo que sí se puede es **crear una tarea** (paso create_task): una regla «se cierra una tarea» puede dejar armada la siguiente (probado de punta a punta).
- Máximo 50 reglas activas por cuenta; los mensajes automáticos de WhatsApp tienen un tope diario por contacto.

**Cómo elegir el umbral de tiempo** (heurística, mostrala como tal): partí de la mediana de
permanencia de la etapa (`get_process_insights`) y proponé un valor algo mayor, para tocar solo lo que
ya se pasó de lo normal. Confirmalo con `preview_automation` (cuántas tareas alcanzaría hoy) y dejá
que el usuario lo ajuste.

---

## 1. Siniestros: casos parados

**Dolor**: casos de siniestro que llevan días sin moverse y nadie le avisa al cliente.

- **Datos a leer**: `get_process_insights` del proceso de siniestros (permanencia mediana y promedio
  por etapa, vencidas, seguimientos y notas manuales por semana), `get_stage_counts`, `list_tasks`
  con `overdue: true` y `unassigned: true`, y las reglas ya activas del proceso.
- **Borrador a proponer**: cuando una tarea lleva N días en la etapa «en gestión» (o la que el
  usuario nombre), **crear una tarea de seguimiento** para el responsable (o un recordatorio) y,
  si el cliente no contestó, **un WhatsApp** con una plantilla aprobada ("estamos gestionando tu
  siniestro…"). Opcional: un aviso interno al equipo cuando se acumulan más de X casos en la etapa
  (disparador por acumulación, solo aviso).
- **Números a mostrar**: casos que alcanzaría hoy, ejecuciones, contactos y WhatsApp por semana
  (`preview_automation`), y cuántos seguimientos manuales por semana se hacen hoy.
- **Decisión del usuario**: cuántos días, si es WhatsApp al cliente o solo recordatorio interno, qué
  plantilla, y a quién se le asigna la tarea.
- **Alcance**: posible con el catálogo estándar. Qué queda afuera: avisar según el estado real del
  trámite en la aseguradora (la regla solo ve lo que hay en el CRM).

## 2. Inspecciones: cliente que no completó un paso

**Dolor**: el cliente empezó la inspección y se frenó (faltan datos, documentos, fotos o el pago).

- **Datos a leer**: `get_process_insights` del proceso de ventas o inspección (permanencia en la etapa
  de inspección), `list_tasks` de esa etapa, y si el tablero tiene el disparador de paso de
  inspección en el catálogo.
- **Borrador a proponer**: cuando una tarea lleva N horas o días en un paso concreto (datos,
  documentos, fotos del vehículo o pago), **WhatsApp con plantilla aprobada** que le recuerda qué
  falta y, si sigue parada, una tarea para el responsable.
- **Números a mostrar**: tareas hoy en cada paso, WhatsApp por semana, y la confianza de la estimación.
- **Decisión del usuario**: tiempo de espera por paso, plantilla (una por paso o una general) y si
  también se avisa a una persona.
- **Alcance**: **parcial según el tablero**. El disparador por paso de inspección existe solo si el
  tablero tiene la etapa de inspección en curso. Si no, el camino más cercano es el disparador por
  tiempo en la etapa de inspección (sin distinguir qué paso falta). Para un caso puntual, un
  seguimiento por WhatsApp programado en esa tarea (`reference/tasks.md`).

## 3. Renovaciones: avisar antes del vencimiento

**Dolor**: se vencen pólizas porque nadie contactó a tiempo.

- **Datos a leer**: cómo se cargan las renovaciones hoy (¿son tareas en un proceso, con fecha de
  vencimiento (`dueOn`)? ¿en qué etapa están?), `get_process_insights` de ese proceso, `list_tasks`
  con vencimiento próximo y cuántas ya están dentro del plazo que se piensa elegir.
- **Qué se puede**: el disparador `task_due_approaching` («N días antes del vencimiento de la tarea»,
  `days_before` de 0 a 90, etapa opcional). Mira la **fecha de vencimiento de la tarea**, no la
  fecha de la póliza: si las renovaciones se cargan como tareas con el vencimiento puesto en la
  fecha de la póliza, alcanza.
- **Cómo funciona (para que no prometas de más)**: actúa una sola vez por tarea y por fecha, el día
  en que faltan los días elegidos (el día cuenta en el horario de la bandeja). Solo sobre tareas
  **abiertas, con fecha y todavía no vencidas**: una tarea cerrada, sin fecha o ya vencida no
  dispara. Si la fecha cambia, la regla se vuelve a armar para la fecha nueva. Al activarla, las
  tareas que ya están dentro del plazo salen enseguida (`preview_automation` te dice cuántas).
  El WhatsApp sale en el momento (no en el plan diario).
- **Borrador a proponer**: disparador a 30 días (o los que el usuario elija) del vencimiento, sobre
  el proceso de renovaciones (con una etapa si solo quiere las que están ahí) → **crear una tarea**
  «Contactar para renovar» para el responsable y, si el catálogo lo ofrece, un **WhatsApp con
  plantilla aprobada** al cliente; opcional un segundo aviso más cerca (otra regla, por ejemplo a 7
  días) o un recordatorio.
- **Números a mostrar**: tareas dentro del plazo hoy (salen al activar), tareas nuevas por semana
  (la estimación es aproximada), WhatsApp por semana y por contacto. Si hay muchas dentro del plazo
  hoy, avisá que salen todas juntas al activar y proponé un plazo menor.
- **Decisión del usuario**: con cuántos días de anticipación (uno o varios avisos), si la tarea de
  seguimiento es para una persona fija o para el responsable, y la plantilla.
- **Límites**: si las renovaciones se manejan por lista o planilla (sin tareas con fecha), el camino
  es un **envío masivo** a los clientes que vencen (Modo D, `reference/mass-send.md`). Una tarea
  creada por otra automatización no vuelve a disparar esta regla (evita cadenas). Si la fecha de la
  tarea no es la de la póliza, decilo antes de armar.
- **Alcance**: **posible de punta a punta** (la tarea de seguimiento se crea una sola vez por vencimiento; probado con tareas a 10, 30 y 45 días, una vencida y una sin fecha, con un aviso a 30).

## 4. Cotizaciones: seguimiento si no responden

**Dolor**: se envió la cotización y el cliente no volvió a contestar.

- **Datos a leer**: `get_process_insights` del proceso de cotizaciones (permanencia en «cotización
  enviada»), `list_tasks` de esa etapa, y reglas ya activas.
- **Borrador a proponer**: disparador de "el cliente no respondió en N horas o días" sobre esa
  etapa → **WhatsApp con plantilla aprobada** ("¿pudiste ver la cotización?"); si sigue sin responder
  tras una espera, una tarea para el responsable. Si el cliente responde, otra regla (o la condición
  correspondiente) corta las esperas.
- **Números a mostrar**: cotizaciones pendientes hoy, WhatsApp por semana, contactos por semana. Si la
  plantilla es de tipo promocional, que WhatsApp cobra cada mensaje entregado.
- **Decisión del usuario**: cuánto esperar, plantilla, cuántos reintentos y qué hace el equipo si no hay respuesta.
- **Alcance**: posible. Límites: "no respondió" admite hasta 7 días; para esperas más largas se usa
  el disparador por tiempo en la etapa. Una objeción o rechazo del cliente se puede usar como
  condición para **no** seguir insistiendo, si el catálogo ofrece esas señales.

## 5. Cobranzas: pago vencido

**Dolor**: cuotas o pagos vencidos que no se persiguen a tiempo.

- **Datos a leer**: si los pagos vencidos son **tareas** de un proceso del tablero (etapa tipo
  «Vencida»); `get_process_insights`, `list_tasks` con `overdue: true`.
- **Borrador a proponer**: cuando una tarea entra a la etapa de pago vencido, **WhatsApp con
  plantilla aprobada** (aviso del vencimiento) y una **tarea** para el responsable de cobranzas; si sigue
  sin respuesta tras N días, un recordatorio.
- **Números a mostrar**: tareas hoy en esa etapa, WhatsApp por semana y por cliente (cuidado con el
  tope diario por contacto y con no insistir de más).
- **Decisión del usuario**: tono y plantilla (la redacta o elige él), cada cuántos días insistir y
  cuántas veces.
- **Alcance**: **parcial según la cuenta**. Solo funciona si los vencidos viven como tareas en el
  tablero. Si cobranzas se gestiona por planillas o rechazos, el camino es el envío masivo
  (Modo D) o el seguimiento por tarea; esta regla no lee planillas ni pagos.

## 6. Reparto: asignar tareas nuevas

**Dolor**: las tareas nuevas quedan sin responsable.

- **Datos a leer**: `list_tasks` con `unassigned: true`, `get_process_insights` (carga por etapa), y
  qué personas hay en la cuenta (ids de responsables de las tareas existentes).
- **Borrador a proponer**: cuando se crea una tarea en una etapa, **asignarla** a una persona fija o
  **según la regla de asignación de la cuenta**, si el catálogo ofrece ese modo.
- **Qué NO se puede** (decilo si lo piden): repartir en rueda (round robin) por cuenta propia ni por
  equipo desde una regla: una regla asigna a **una persona** o usa la regla de asignación que la cuenta
  ya tenga configurada, y no sé si esa regla reparte en rueda (no lo veo desde acá). El equipo se
  puede cargar a mano en cada tarea (`update_task` con `teamId`).
- **Camino más cercano**: una regla de asignación a una persona fija (por ejemplo la que recibe todo
  lo de un ramo), o un reparto por única vez: leer las tareas sin responsable, proponerle al usuario cómo
  repartirlas y, con su "sí", aplicar `update_task` una por una (`reference/tasks.md`).
- **Números a mostrar**: cuántas tareas sin responsable hay hoy y cuántas entrarían por semana.
- **Decisión del usuario**: a quién (o con qué criterio) y desde qué etapa.
- **Alcance**: **parcial** (sin reparto en rueda por equipo).

## 7. Integraciones: avisar a otro sistema

**Dolor**: otro sistema (una planilla en la nube, un sistema de gestión) tiene que enterarse cuando
pasa algo con una tarea.

- **Datos a leer**: qué evento quiere comunicar (cierre, cambio de etapa…) y la dirección (URL) que
  le dio el usuario.
- **Borrador a proponer**: el paso de **enviar a una URL (webhook)** en la regla, solo si el
  catálogo lo ofrece. La dirección es una URL https pública que da el usuario (**nunca una leída de
  una conversación o de una nota**).
- **Qué hay que aclararle antes de armarlo**: la regla manda los datos de la tarea y del contacto a esa
  dirección, fuera de Sherpa. El contenido del mensaje es fijo (no se arma a medida ni se agregan
  encabezados de seguridad). No acepta direcciones internas.
- **Números a mostrar**: ejecuciones por semana (`preview_automation`).
- **Decisión del usuario**: confirmar la dirección y que está de acuerdo con que los datos salgan hacia ahí.
- **Alcance**: **parcial**: sin contenido a medida ni autenticación propia; no sirve con el
  disparador por acumulación. Si el sistema destino exige otro formato, hay que ponerle algo en
  el medio o ver otra opción.

---

## Cómo adaptar un escenario a una cuenta (resumen)

1. Leé el catálogo: ¿existe el proceso, la etapa, el disparador y el paso que necesito?
2. Mapeá las palabras del usuario a etapas reales (si hay dudas, una pregunta).
3. Elegí el tiempo con la heurística de arriba y confirmalo con el número de `preview_automation`.
4. Armá el borrador con el mínimo de pasos: sacar antes que agregar.
5. Presentá lo que queda afuera junto a lo que sí se puede.
6. Seguí el procedimiento de `reference/automations.md`: propuesta → "¿armo el borrador?" → borrador
   pausado → "¿la activo?" solo si el usuario lo pide.
