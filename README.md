# Account Reader

Visor para el export de datos personales de una cuenta de Riot Games. Abres el `.zip` que te envía Riot y puedes recorrer los chats, compras, inicios de sesión, sanciones, reportes, tickets de soporte y el historial de cada juego sin abrir cientos de JSON a mano.

**Web:** https://riot.jonaykb.com/

Disponible en español, inglés, francés, alemán y portugués (se detecta el idioma del navegador y se puede cambiar). Cada idioma tiene su propia dirección con su vista previa al compartir: [/es/](https://riot.jonaykb.com/es/), [/fr/](https://riot.jonaykb.com/fr/), [/de/](https://riot.jonaykb.com/de/) y [/pt/](https://riot.jonaykb.com/pt/).

Se puede instalar como app y funciona sin conexión después de la primera visita.

## Privacidad

Todo se procesa en el navegador. El zip no se sube a ningún servidor y nada se guarda al cerrar la pestaña. No hay analítica ni peticiones externas: las fuentes van incluidas en la build.

## Qué muestra

| Vista | Contenido |
|---|---|
| Resumen | Gasto real, partidas, mensajes, sanciones, actividad de sesión por mes |
| Wrapped | Historias a pantalla completa con lo más curioso de tu cuenta: primero un resumen general y después uno por juego, con imagen descargable para compartir |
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
pnpm build    # build estática en dist/ (incluye /es/, /fr/, /de/, /pt/ y sw.js)
pnpm og       # regenera las imágenes Open Graph e iconos (necesita Firefox e ImageMagick)
```

Vite + React + TypeScript, `fflate` para descomprimir y `@tanstack/react-virtual` para tablas grandes. Cada push a `main` se despliega en GitHub Pages con `.github/workflows/deploy.yml`.

## Licencia

© 2026 JonayKB. Todos los derechos reservados. El código es visible pero **no es software libre**: no se permite copiarlo, modificarlo, redistribuirlo ni publicarlo en otro dominio sin permiso por escrito. Consulta [LICENSE](LICENSE).

Account Reader isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
