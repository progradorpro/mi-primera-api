# Respaldo de monitoreo con UptimeRobot

Objetivo: mantener despierta la API en Render y avisar si se cae, **desde fuera** de tu equipo. Es independiente de la tarea programada de DSH (que corre solo mientras la app está abierta).

## Datos del servicio

| Dato | Valor |
| --- | --- |
| URL a monitorear | `https://primera-api-q77n.onrender.com/health` |
| Método | `GET` |
| Respuesta esperada | HTTP `200` |
| Keyword esperada | `"estado":"ok"` |
| Frecuencia recomendada | **5 minutos** (plan free) |
| Latencia observada | ~700 ms en caliente; 30-60 s si estaba dormido |

La URL `/health` responde `200` solo si el proceso está vivo **y** conectado a MongoDB. Por eso conviene usar también el chequeo por keyword: un `200` con `"estado":"degradado"` significaría que la base se cayó aunque el servidor siga arriba.

## Pasos (2 minutos)

1. Entrá a https://uptimerobot.com y creá una cuenta gratis (no pide tarjeta).
2. **Dashboard** → **+ Add New Monitor**.
3. Completá:

| Campo | Valor |
| --- | --- |
| Monitor Type | `HTTP(s)` |
| Friendly Name | `primeraApi · Render` |
| URL | `https://primera-api-q77n.onrender.com/health` |
| Monitoring Interval | `5 minutes` (o el mínimo que permita el plan) |
| Monitor Timeout | `60` segundos |

4. En **Advanced settings**:
   - **Alert Contacts**: tu email (viene precargado).
   - **Keyword** (opcional pero recomendado):
     - Type: `Keyword`
     - Keyword: `"estado":"ok"`
     - Keyword type: `exists`
     - Case sensitive: `No`

5. **Create Monitor**.

## Por qué 5 minutos y no 10

Render duerme tras **15 minutos** sin tráfico. Con un ping cada 5 minutos hay 3 oportunidades por ventana de sueño, y cada chequeo fallido se reintenta, así que el monitor casi nunca reporta "down" cuando en realidad solo estaba frío.

## Redundancia: dos monitores, no uno

| Monitor | Dónde corre | Ventaja | Límite |
| --- | --- | --- | --- |
| Cron de DSH (cada 10 min) | Tu equipo | Ya configurado, sin cuentas nuevas | Solo corre con DSH abierto |
| UptimeRobot (cada 5 min) | Servidores de UptimeRobot | 24/7, avisa por email | Requiere cuenta |

Tener los dos no duplica problemas: si DSH está cerrado, UptimeRobot mantiene el servicio despierto; si UptimeRobot se cae, DSH lo cubre. El único efecto secundario es que el servicio recibirá un ping cada pocos minutos, lo cual es intrascendente para el plan free.

## Alta por API (con API key)

UptimeRobot tiene API REST. La versión vigente es la **v3**; la v2 es legacy. Los nombres exactos de los campos dependen de la versión, así que no los fijo acá para no darte una llamada que falle.

1. Entrá a https://dashboard.uptimerobot.com/integrations
2. **Integrations & API** → **API** → creá una **Main API Key**
3. Documentación de parámetros: https://uptimerobot.com/api/v3/

Valores que debe llevar el monitor, sin importar la sintaxis:

| Dato | Valor |
| --- | --- |
| URL | `https://primera-api-q77n.onrender.com/health` |
| Tipo | HTTP(s) |
| Intervalo | 5 minutos |
| Keyword | `"estado":"ok"` (debe existir) |

Si me pasás la API key, lo creo yo con la sintaxis de la v3 y te muestro la respuesta de la API confirmando el alta.

## Alta sin API key (flujo para agentes)

UptimeRobot publica un flujo pensado para asistentes de IA: se envía la URL y el email del dueño, el dueño confirma con un clic en el correo y el monitor queda activo en el plan free (`Quick Monitor Setup for AI agents`, https://uptimerobot.com/api/).

Para usar ese camino conmigo necesito:

1. El **email** donde querés recibir las alertas.
2. Que hagas el clic de confirmación que te va a llegar.

Con eso hago el alta y te confirmo que el monitor está pidiendo `/health` cada 5 minutos.

## Qué hacer si llega una alerta

1. Abrí `https://primera-api-q77n.onrender.com/health` en el navegador.
2. Si tarda: probablemente estaba dormido; esperá 60 s y reintentá.
3. Si responde `503` o `{"estado":"degradado"}`: revisá MongoDB Atlas (IP allowlist y usuario) y los logs de Render.
4. Si no responde nada: revisá el deploy en https://dashboard.render.com/web/srv-dcavba97lnhs73d07erg
