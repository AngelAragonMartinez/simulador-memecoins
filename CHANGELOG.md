# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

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
