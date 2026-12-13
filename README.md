# Simulador de memecoins en Solana

Página que **simula** en pesos mexicanos una "mesa autónoma" de 6 agentes que compra y vende memecoins de Solana, con todas las comisiones del camino: Bitso, la red Solana, el pool de PumpSwap y la cartera (Phantom o Jupiter).

> **Solo es una simulación. No es asesoría financiera.** No usa dinero real, no se conecta a ninguna cartera, no pide claves ni frases de recuperación y no tiene botones de compra.

Página publicada: https://angelaragonmartinez.github.io/simulador-memecoins/

## Qué hace

- **Repetición:** reproduce velas reales de 1 minuto del 13 de diciembre de 2026 (de 6:08 a 9:08, hora UTC−6) de 4 memecoins. La primera hora solo mide volumen; los agentes operan las 2 horas siguientes.
- **En vivo (opcional):** lee la API pública de GeckoTerminal desde tu navegador, sin clave y sin cookies. Si no puede leerla, lo dice y no inventa precios.
- **6 agentes, todos reglas fijas de código (ninguno es una IA):** Scout (busca pools), Filter (descarta riesgos), Analyst (ordena por volumen), Executor (compra), Risk (stop y trailing) y Logger (bitácora).
- **Reglas de saldo:** meta de ganancia, devolver como máximo una parte de lo ganado y pérdida máxima. Al activarse, vende todo y deja de operar.
- **Gráfica táctil:** arrastra, pellizca y toca una vela para ver precio, hora y volumen.

## Cómo usarla

1. Abre la página publicada en el celular o la computadora.
2. Mira el saldo "si retiras" (ya con todas las comisiones de salida).
3. Abre **Reglas y capital** para cambiar el capital (1,000 MXN por defecto) y las reglas; todo se recalcula.
4. En **Por qué quedó en pérdida y qué aprendí** puedes probar la variante prudente con un botón.

## Resultados honestos

- Con 1,000 MXN, la configuración del video termina en **974.53 MXN**. La técnica sola ganó 137 MXN, pero las comisiones se llevaron 163 MXN.
- Solo entrar y salir sin operar cuesta 17.25 MXN (queda en 982.75 MXN).
- Se probaron 9 variantes en la muestra de 3 horas y en 5 horas anteriores de BEAT y JOB que no se usaron para ajustar. **Ninguna variante le ganó a no operar en las dos pruebas.**
- El stop de −15% parecía el mejor (+70 MXN) solo porque una moneda subió unas 5 veces: es sobreajuste.
- 8 horas de 4 monedas son pocos datos. Las 4 monedas se eligieron porque estaban en tendencia, lo que favorece al bot (sesgo de supervivencia).

## Fuentes de precios y comisiones

| Dato | Valor usado | Fuente | Estado |
|---|---|---|---|
| Velas de 1 minuto, liquidez y dueños | Datos públicos | [GeckoTerminal API](https://www.geckoterminal.com/dex-api), 13 dic 2026 | Verificado |
| Precio SOL/MXN (compra y venta) | 1,142.30 y 1,141.48 | [Bitso](https://bitso.com/), 13 dic 2026 9:11 | Verificado |
| Comisión de Bitso, taker | 0.78% | [bitso.com/fees](https://bitso.com/fees), 13 dic 2026 | Verificado |
| SPEI de entrada y salida | Sin costo | [Bitso](https://bitso.com/mx/fees/transactions), 12 dic 2026 | Verificado |
| Retiro de SOL | 0.00078 SOL | [Bitso](https://bitso.com/mx/fees/transactions), 12 dic 2026 | Verificado |
| Comisión del pool PumpSwap | 1.25% a 0.30% según el valor | [pump.fun](https://www.pump.fun/docs/fees), versión del 7 dic 2026 | Verificado |
| Comisión de Jupiter | 0% a 0.5% | [Jupiter](https://docs.jup.ag/user-docs/trade/swap/fees) | Verificado (sin fecha en la página) |
| Comisión base de Solana | 0.000005 SOL | [Solana](https://solana.com/docs/core/fees/fee-structure) | Verificado |
| Comisión de Phantom | 0.85% | [Phantom](https://help.phantom.com/hc/en-us/articles/6048249796243-Swap-tokens-in-Phantom) ("en algunos pares") | Supuesto |
| Comisión de prioridad | 0.0001 SOL | Variable según la red | Supuesto |
| Depósito por cuenta de token | 0.00203928 SOL | Se recupera al cerrar la cuenta | Supuesto |
| Slippage extra | 0.5% por lado | Además del impacto por liquidez | Supuesto |

## Limitaciones

- Los stops se venden justo al precio del stop; en la realidad suelen ejecutarse más abajo.
- No simula rugs, tokens que no se pueden vender, bots que se adelantan (MEV) ni transacciones fallidas.
- Con 1,000 MXN cada compra es de unos 5 dólares, así que las comisiones fijas pesan mucho.
- La liquidez de cada pool se estima con un modelo de producto constante a partir de la liquidez real al final del tramo.

## Estructura

```
index.html        Página final (generada, lista para GitHub Pages)
src/              Código fuente: motor de simulación, modo en vivo y plantilla
build/            Scripts para armar la página, datos procesados y pruebas
data/             Velas originales copiadas de GeckoTerminal
```

## Reconstruir y probar

Necesitas Python 3 y Node.js. No hay dependencias externas.

```
python3 -I build/data.py data/raw build/data.json
python3 -I build/data_val.py data/raw_val data/raw build/data_val.json
node build/lessons.js build/data.json build/data_val.json build/lessons.json
python3 -I build/build.py src build/data.json index.html build/lessons.json --web
node build/test.js && node build/livetest.js && node build/domtest.js index.html
```

## Seguridad

Ver [SECURITY.md](SECURITY.md). El diseño está alineado con buenas prácticas de OWASP (Top 10 y ASVS) e ISO/IEC 27001 y 25010, pero **no está certificado** ni auditado por terceros.

## Licencia

Pendiente: el autor aún no elige licencia. Mientras tanto, aplican los derechos de autor por defecto.
