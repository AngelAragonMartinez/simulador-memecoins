# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [1.1.0] - 2026-12-13

### Agregado
- Reglas para operar menos: máximo de compras, no recomprar un token que tocó su stop y comprar solo si subió más que el costo de la operación completa.
- Reglas para esperar antes de vender: stop al cierre de la vela, velas seguidas bajo el stop, tiempo mínimo y venta inmediata ante una caída fuerte.
- 7 variantes nuevas en la tabla, incluida "una posición a la vez y solo salen los límites", y el costo de una operación completa (4.3% a 5.2%).
- Capturas del simulador en `docs/` y README nuevo.

### Corregido
- Modo en vivo: GeckoTerminal limitaba las lecturas (429) y el navegador solo veía "Failed to fetch". Ahora las espacia (6 por minuto, 2.5 s entre cada una), espera 90 s si lo frenan y reintenta los datos de dueños cada 2 minutos en vez de rendirse tras 3 fallos.

### Seguridad
- SECURITY.md explica qué ven GitHub y GeckoTerminal de quien abre la página.

## [1.0.0] - 2026-12-13

### Agregado
- Simulador en MXN con 6 agentes (Scout, Filter, Analyst, Executor, Risk, Logger) y todas las comisiones de Bitso, Solana, PumpSwap y Phantom o Jupiter.
- Repetición de 3 horas de velas reales de 1 minuto (4 memecoins) del 13 de diciembre de 2026.
- Modo en vivo que lee la API pública de GeckoTerminal, con límite de peticiones y validación de datos.
- Reglas de saldo: meta de ganancia, devolver parte de lo ganado y pérdida máxima.
- Gráfica de velas táctil (arrastrar, pellizcar, tocar para ver detalles) y curva de capital.
- Sección "Por qué quedó en pérdida y qué aprendí": desglose por causa y 9 variantes probadas en la muestra y en 5 horas anteriores de BEAT y JOB.
- Filtro opcional "comprar solo si subió en la última hora" y botón de variante prudente.
- README, SECURITY.md y este CHANGELOG.

### Seguridad
- CSP estricta con huellas sha256, conexión solo a la API de GeckoTerminal, sin dependencias externas, sin `innerHTML` y `referrer` desactivado.
- `.gitignore` para evitar subir archivos `.env` y otros secretos por accidente.
