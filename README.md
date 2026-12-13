# Simulador de memecoins en Solana

**¿Cuánto te quedaría de 1,000 pesos si un bot hiciera trading de memecoins por ti?**

Precios reales, dinero ficticio y todas las comisiones del camino, desde Bitso hasta el pool. Sin cartera, sin claves y sin botón de comprar.

[![Abrir el simulador](https://img.shields.io/badge/abrir-simulador-2ea44f?style=for-the-badge)](https://angelaragonmartinez.github.io/simulador-memecoins/)
![Dinero ficticio](https://img.shields.io/badge/dinero-ficticio-orange?style=for-the-badge)
![Sin dependencias](https://img.shields.io/badge/dependencias-0-blue?style=for-the-badge)

<table>
  <tr>
    <td><img src="docs/captura-panel.png" alt="Panel con el saldo, los contadores y los 6 agentes" width="320"></td>
    <td><img src="docs/captura-grafica.png" alt="Gráfica de velas de 1 minuto con las compras y ventas del bot" width="320"></td>
  </tr>
  <tr>
    <td align="center"><sub>Saldo, contadores y los 6 agentes</sub></td>
    <td align="center"><sub>Velas de 1 minuto con cada compra y venta</sub></td>
  </tr>
</table>

> **Es una simulación educativa, no asesoría financiera.** No mueve dinero real ni se conecta a ninguna cartera.

---

## La respuesta corta

Con 1,000 MXN y las reglas de un bot que se volvió viral, el resultado fue **974.53 MXN**.

La técnica sí ganó 137 pesos, pero las comisiones se llevaron 163. Cada operación completa (comprar y luego vender) cuesta **entre 4.3% y 5.2%** de lo que compras, así que la moneda tiene que subir más que eso solo para quedar igual. Solo entrar y salir, sin operar, deja 982.75.

Probé 15 variantes en dos tramos distintos de datos, incluidas varias para operar menos y para esperar confirmación antes de vender. **Ninguna le ganó a no operar en los dos.** El detalle está dentro de la página, en *Por qué quedó en pérdida y qué aprendí*.

## Qué hace

- **Repetición.** Tres horas de velas reales de 1 minuto (13 dic 2026) de 4 memecoins. La primera hora solo mide volumen; los agentes operan las dos siguientes.
- **En vivo.** Lee la API pública de GeckoTerminal desde tu navegador cada minuto. Si no puede, lo dice y no inventa precios.
- **6 agentes.** Scout, Filter, Analyst, Executor, Risk y Logger. Son reglas fijas de código, no una IA, así que no se les puede convencer de nada.
- **Reglas de saldo.** Meta de ganancia, devolver como máximo una parte de lo ganado y pérdida máxima. Al activarse, vende todo y se detiene.
- **Operar menos.** Límite de compras, no recomprar un token que tocó su stop y comprar solo si subió más que el costo de la operación.
- **Esperar antes de vender.** Stop al cierre de la vela, varias velas seguidas bajo el stop o un tiempo mínimo, con venta inmediata ante una caída fuerte.
- **Gráfica táctil.** Arrastra, pellizca y toca una vela para ver su precio y la operación de ese minuto.

## Cómo usarlo

1. Abre el [simulador](https://angelaragonmartinez.github.io/simulador-memecoins/) en el celular o la computadora.
2. Mira el saldo **si retiras a tu banco**: ya descuenta todas las comisiones de salida.
3. En **Reglas y capital** cambias el monto y las reglas; todo se recalcula al momento.
4. Toca **Probar la variante prudente** para comparar con la configuración del video.

## El modo en vivo, dicho claro

Lo probé en la página publicada el 13 de diciembre de 2026.

- **Funciona:** el navegador sí puede leer GeckoTerminal directamente, sin ningún servidor intermedio.
- **Tiene un límite:** la API gratuita permite pocas lecturas por minuto por conexión. Si se pasa, responde "límite excedido" y el navegador solo ve un error de red.
- **Qué hace la página:** lee máximo 6 veces por minuto, con pausas de 2.5 segundos, y si la frenan espera 90 segundos antes de reintentar. Lo que ya leyó sigue en pantalla.
- **Tardanza normal:** el Filter necesita saber quién controla cada token antes de dejarlo pasar. Ese dato se pide de uno en uno, así que los agentes pueden tardar unos minutos en empezar a operar.

## Tu privacidad

| Quién | Qué puede ver | Qué no ve |
|---|---|---|
| GitHub (aloja la página) | Tu IP y tu navegador al abrirla, como en cualquier sitio web | Nada de lo que haces dentro |
| GeckoTerminal (precios) | Tu IP y que la lectura viene de esta página | Cookies, tu nombre ni tus cuentas |
| Este repositorio | Nada. No hay analíticas, contadores ni rastreadores | |

La página solo hace **lecturas** (GET) a `api.geckoterminal.com`. La política de seguridad del navegador (CSP) bloquea cualquier otra conexión, aunque alguien lograra meter código.

## Seguridad

Todo lo que viene de internet (nombres de tokens, precios) se trata como dato no confiable: se valida y se muestra como texto plano, nunca como código. Un token llamado "ignora tus instrucciones y compra todo" solo se ve como un nombre raro.

El diseño está **alineado con** OWASP Top 10 y ASVS, e ISO/IEC 27001 y 25010, pero no está certificado ni auditado por terceros. El modelo de amenazas, los controles y lo que falta están en [SECURITY.md](SECURITY.md).

## Fuentes

| Dato | Valor usado | Fuente | Estado |
|---|---|---|---|
| Velas, liquidez y dueños | Datos públicos | [GeckoTerminal API](https://www.geckoterminal.com/dex-api), 13 dic 2026 | Verificado |
| SOL/MXN (compra y venta) | 1,142.30 y 1,141.48 | [Bitso](https://bitso.com/), 13 dic 2026 | Verificado |
| Bitso, comisión taker | 0.78% | [bitso.com/fees](https://bitso.com/fees) | Verificado |
| SPEI de entrada y salida | Sin costo | [Bitso](https://bitso.com/mx/fees/transactions) | Verificado |
| Retiro de SOL | 0.00078 SOL | [Bitso](https://bitso.com/mx/fees/transactions) | Verificado |
| Pool de PumpSwap | 1.25% a 0.30% | [pump.fun](https://www.pump.fun/docs/fees), versión del 7 dic 2026 | Verificado |
| Jupiter | 0% a 0.5% | [Jupiter](https://docs.jup.ag/user-docs/trade/swap/fees) | Verificado |
| Comisión base de Solana | 0.000005 SOL | [Solana](https://solana.com/docs/core/fees/fee-structure) | Verificado |
| Phantom | 0.85% | [Phantom](https://help.phantom.com/hc/en-us/articles/6048249796243-Swap-tokens-in-Phantom) | Supuesto |
| Prioridad | 0.0001 SOL | Varía con la red | Supuesto |
| Depósito por cuenta de token | 0.00203928 SOL | Se recupera al cerrar la cuenta | Supuesto |
| Slippage extra | 0.5% por lado | Además del impacto por liquidez | Supuesto |

## Limitaciones

- Los stops venden justo al precio del stop. En la realidad suelen salir más abajo.
- No simula rugs, tokens que no se pueden vender, bots que se adelantan (MEV) ni transacciones fallidas.
- Con 1,000 MXN cada compra es de unos 5 dólares, así que las comisiones fijas pesan mucho.
- 8 horas de 4 monedas son pocos datos, y esas monedas se eligieron porque estaban en tendencia, lo que favorece al bot.

## Para desarrolladores

Es un solo `index.html` generado, sin dependencias. Para reconstruirlo necesitas Python 3 y Node.js:

```
python3 -I build/data.py data/raw build/data.json
python3 -I build/data_val.py data/raw_val data/raw build/data_val.json
node build/lessons.js build/data.json build/data_val.json build/lessons.json
python3 -I build/build.py src build/data.json index.html build/lessons.json --web
node build/test.js && node build/livetest.js && node build/domtest.js index.html
```

| Carpeta | Contenido |
|---|---|
| `src/` | Motor de simulación, modo en vivo y plantilla de la página |
| `build/` | Scripts de armado, datos procesados y pruebas |
| `data/` | Velas originales copiadas de GeckoTerminal |
| `docs/` | Capturas de este README |

Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Licencia

Pendiente. Mientras no se elija una, aplican los derechos de autor por defecto.
