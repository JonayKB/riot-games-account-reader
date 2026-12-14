# Riot Account Reader

Visor para el export de datos personales de una cuenta de Riot Games. Abres el `.zip` que te envía Riot y puedes recorrer los chats, compras, inicios de sesión, sanciones, reportes, tickets de soporte y el historial de cada juego sin abrir cientos de JSON a mano.

**Web:** https://jonaykb.github.io/riot-games-account-reader/

## Privacidad

Todo se procesa en el navegador. El zip no se sube a ningún servidor y nada se guarda al cerrar la pestaña. No hay analítica ni peticiones externas: las fuentes van incluidas en la build.

## Qué muestra

| Vista | Contenido |
|---|---|
| Resumen | Gasto real, partidas, mensajes, sanciones, actividad de sesión por mes |
| Chat | Chats de LoL y TFT por partida (selección, partida, post-partida), búsqueda global |
| Cuenta y actividad | Perfil, inicios de sesión, IPs agrupadas, cambios en la cuenta |
| Compras y pagos | Pagos con dinero real de todos los juegos, tienda de LoL, compras en cada juego |
| Conducta | Línea temporal de sanciones y reportes hechos frente a recibidos |
| Soporte | Tickets de Zendesk con sus conversaciones |
| Juegos | Cada archivo de LoL, TFT, VALORANT, LoR, Wild Rift, 2XKO… como tabla o ficha |
| Archivos | Explorador del zip con vista de tabla o JSON y descarga |

Los archivos se reconocen por carpeta y nombre, con o sin el sufijo `_uc` y sin importar mayúsculas. Lo que la app no conoce se muestra igualmente con el visor genérico, así que los exports con datos distintos (2XKO, transcripciones de voz, etc.) también se ven. Todas las tablas se pueden ordenar, filtrar y exportar a CSV.

## Cómo pedir tus datos

Desde el [soporte de Riot](https://support.riotgames.com/en-us/riot/account/request-personal-account-data-and-history), con un ticket de solicitud de datos personales. Tarda hasta 30 días.

## Desarrollo

```sh
pnpm install
pnpm dev      # servidor local
pnpm test     # tests (vitest)
pnpm build    # build estática en dist/
```

Vite + React + TypeScript, `fflate` para descomprimir y `@tanstack/react-virtual` para tablas grandes. Cada push a `main` se despliega en GitHub Pages con `.github/workflows/deploy.yml`.

Proyecto independiente, sin relación con Riot Games.
