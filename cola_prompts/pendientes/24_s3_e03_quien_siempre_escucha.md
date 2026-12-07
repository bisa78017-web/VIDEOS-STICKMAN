Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas virales de contadores emocionales + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e03_quien_siempre_escucha_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos y contadores HUD:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de los contadores y títulos para lectura 100% nítida en celular.
3. **Oclusión 3D real y cero contraluz invertido:** `depthTest` limpio y **rim-light dorado** cuando entra la luz cálida de la puerta.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en calle lluviosa, cafetería y habitación solitaria.
5. **Micro-actuación humana:** gestos cálidos de ayuda, cansancio real al quedarse solo, sorpresa emotiva al ver la puerta abrirse y abrazo/mano en hombro (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB`, salto real `>= +10 dB` en el drop emocional (`9.00s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** 3 escenarios detallados con primer plano, plano medio y fondo (calle nocturna con farolas y edificios bajo lluvia, mesa de café con tazas y ventana, dormitorio solitario con cama, ventana y puerta entreabierta).
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** personajes sentados en silla/cama con `pull` limpio para que ningún mueble corte piernas ni brazos; pies apoyados en el suelo real; verifica recortes ampliados en momentos de contacto.

### 1. AUDIO EXACTO (NUEVO BEAT EMOCIONAL + SUBIDA EN 9.00s)
- **Track exacto (nuevo en `beats edit/`):** `beats edit/20 - Beat Silent Smile (GiaNina).mp3` cortado EXACTAMENTE desde **`38.0s` hasta `60.0s`** (22 segundos — tiene una subida emocional natural justo en `47.0s`, es decir, segundo **`9.00s`** del video!).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 8.5s (Intro íntimo):** mantiene el tramo `38.0s–46.5s` suave e íntimo (`-21` a `-22 dB`, `<= -18 dB`) con SFX muy delicados de lluvia, pasos alejándose y un pequeño `tick` suave cada vez que sube el contador izquierdo.
  - **8.5s – 8.95s (Silencio de habitación):** **dos golpes suaves y cálidos en la puerta (`TOC, TOC`) en `8.6s`**.
  - **9.00s – 22.0s (DROP EMOCIONAL en `47.0s` del MP3):** abre por completo y eleva ganancia a `-11` / `-12 LUFS` (salto real `>= +10 dB`) sincronizado con el contador derecho cambiando de **`x0` a `x1`** en oro brillante!

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — DOBLE CONTADOR EN VIVO (`x52 | x0 → x1`)
Concepto: **"EL QUE SIEMPRE ESCUCHA"** — ultra-emocional, hecho para ser el video más guardado y compartido de la Temporada 3. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

**HUD superior limpio fijo durante todo el video (dentro de márgenes seguros):**
- Dos cajas elegantes lado a lado:
  - Izquierda (ámbar tenue): `AYUDÓ: x14` (va subiendo hasta `x52`)
  - Derecha (azul-gris apagado): `¿ESTÁS BIEN?: x0` (permanece en `x0` hasta `9.0s`, luego brilla en oro a **`x1`**!)

**Secuencia lineal:**
- **0.0s – 6.0s (Montaje rápido de 3 escenas dando sin pedir nada — contador sube `x14 → x31 → x52`):**
  1. `0.0s–2.0s` (Calle nocturna azul fría con farolas): ayuda a levantarse a un amigo que cayó (`AYUDÓ: x14` | `¿ESTÁS BIEN?: x0`). El otro se va sonriendo; nuestro stickman queda con una grieta en el pecho.
  2. `2.0s–4.0s` (Lluvia nocturna): le entrega su propio paraguas a otra persona y se queda mojándose solo (`AYUDÓ: x31` | `¿ESTÁS BIEN?: x0`).
  3. `4.0s–6.0s` (Mesa de cafetería 3D con tazas y ventana): escucha con paciencia a un amigo que habla y se desahoga, luego se queda solo en la mesa vacía (`AYUDÓ: x52` | `¿ESTÁS BIEN?: x0`).

- **6.0s – 8.95s (La soledad del fuerte — `x52 | x0` + `TOC, TOC`):**
  - Corte a su dormitorio oscuro 3D en luz azul fría: está sentado en el borde de su cama (piernas adelantadas con `pull`, cero clipping!), encorvado y agotado, con sus grietas oscuras marcadas.
  - Los contadores arriba muestran el golpe silencioso: `AYUDÓ: x52` | `¿ESTÁS BIEN?: x0`.
  - **En `8.6s`:** se oyen **dos golpes suaves en la puerta (`TOC, TOC`)** y él levanta despacio la cabeza.

- **9.00s – 16.5s (EL DROP EMOCIONAL en `9.00s` — La puerta se abre en luz Ámbar y `x0` cambia a `x1`):**
  - **Exacto en `9.00s`:** la puerta del dormitorio se abre dejando entrar un **haz cálido de luz ámbar dorada** con partículas flotando.
  - Entra **UNA SOLA PERSONA** iluminada en oro suave. Al mismo tiempo, en el HUD superior la caja derecha hace un **destello dorado y gira de `x0` a `x1`** (`¿ESTÁS BIEN?: x1`)!
  - Se acerca tranquilo (de perfil, Regla 8!), **se sienta a su lado en el borde de la cama y apoya su mano cálida sobre su hombro** (`12.0s–16.5s`). Al sentir ese apoyo real, las **grietas Kintsugi** de nuestro protagonista se encienden suavemente en oro vivo!

- **16.5s – 22.0s (Cierre íntimo con movimiento continuo — Sin congelar):**
  - Ambos permanecen sentados lado a lado en la habitación que ahora pasó de azul frío a un **resplandor ámbar cálido**, mientras la cámara hace un *dolly-out* lento y respetuoso hasta `22.0s`.
  - Texto final en 2 golpes (debajo del HUD, con degradado oscuro suave y márgenes seguros):
    `NO NECESITAS QUE TODOS PREGUNTEN.`
    `BASTA CON UNO QUE SÍ SE QUEDE.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, golpe `TOC TOC` en `8.6s`, salto `>= +10 dB` en `9.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto de cama/silla/mesa (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e03_es.jpg`) verificando:
   - Que ambos contadores (`AYUDÓ: x52` y `¿ESTÁS BIEN?: x0 → x1`) se leen clarísimos en celular con tildes perfectas (`AYUDÓ`, `¿ESTÁS`, `SÍ`).
   - Riqueza de los 3 escenarios 3D y transición emotiva de azul frío a ámbar cálido.
3. Guarda los scripts en `s3_e03/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
