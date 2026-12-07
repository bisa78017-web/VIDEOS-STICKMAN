Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Vamos a producir el **Piloto #11 en ESPAÑOL**: **`output/piloto_11_tormenta_remo_es.mp4`** (**21 segundos exactos**, 1080x1920, H.264 + AAC), manteniendo nuestra firma visual (**Noir Ámbar + grietas doradas Kintsugi + stickman 2D con trazo de tinta a 12 fps sobre océano 3D con olas, lluvia y reflejos a 30 fps**).

### 1. REFERENCIA VISUAL Y AUDIO EXACTO
- **Referencia visual (solo el concepto de bote de madera sobre olas oscuras bajo un foco volumétrico; SIN pantalla dividida, SIN historia de pareja y SIN casa al final):** `videos virales/rise.of.within/03 - 616K - One picked up an oar.mp4` (extrae 6 frames con `ffmpeg` primero para ver la silueta del bote y la curva de la ola).
- **Audio exacto:** `beats edit/02 - Dark Discipline Beat - Stargeeks [Ref 2].mp3` cortado EXACTAMENTE desde **`0.0s` hasta `21.0s`** (con fade-out suave en `20.5s–21.0s` para eliminar el silencio posterior a `21s`):
  - **OJO con la dinámica real (conserva intacto el salto de +16 dB):** aplica ganancia uniforme suave para que el drop quede en torno a `-12` / `-13 LUFS` sin comprimir el contraste entre `0–8.5s` y `9.5–20.5s`.
  - **0.0s – 8.5s:** música desde el segundo 0 + SFX realistas de lluvia fuerte, olas rompiendo y madera crujiendo (crujido seco de remo rompiéndose en `6.5s`).
  - **9.0s – 9.5s (DROP REAL DE +16 dB):** impacto visual en `9.0s–9.5s` + *beat-sync* en cada remada y ola dorada.
  - **16.5s (Micro-respiro natural `-20.5 dB` → golpe en `17.0s`):** corte exacto al plano general revelador del cierre.

### 2. HISTORIA LINEAL 100% ENTENDIBLE SIN LEER (ESPAÑOL)
Usa fuente limpia con soporte completo de tildes (`Á, É, Í, Ó, Ú, Ñ`) dentro de zonas seguras de TikTok:

- **0.0s – 4.8s (El mar oscuro — El atajo vs. la tormenta):**
  - Escenario oceánico 3D nocturno bajo lluvia **azul-gris fría** y foco volumétrico sobre un **bote pequeño de madera** con nuestro stickman *Kintsugi* remando solo.
  - Al fondo pasa rápida y cómoda una **lancha moderna con luces azul neón** llena de siluetas mirando pantallas, desviándose para esquivar las nubes negras.
  - Frente a nuestro stickman se levanta una **ola gigante oscura** que bloquea el horizonte.
  - Texto superior limpio (`0–4.6s`): `TODOS BUSCAN UN MAR EN CALMA.`

- **4.8s – 8.9s (Impacto de la ola + Remo partido en el silencio de `8.5s`):**
  - La ola inclina brutalmente el bote (`5.0s–6.8s`) y **el remo se parte en dos** por la fuerza del agua.
  - Plano cercano (`7.0s–8.9s`, coincidiendo con la caída del beat en `8.5s`): el protagonista cae sobre la madera empapada, mira el remo partido… sus **grietas doradas Kintsugi** se encienden intensamente en pecho y brazos, junta las piezas del remo y **las suelda con una línea brillante de oro Kintsugi**, clavando el remo con fuerza en el agua.

- **9.0s – 16.5s (EL DROP en `9.0s–9.5s` — Cruzar la ola en luz Ámbar):**
  - Exacto en `9.0s–9.5s`: flash dorado + shake de cámara → el bote **atraviesa y rompe la cresta de la ola gigante de frente** entre espuma iluminada en oro.
  - `10.0s – 16.5s` (*beat-sync*): con cada remada sincronizada al bombo, el remo deja **ondas concéntricas doradas luminosas sobre el agua negra 3D**; las nubes se abren y la iluminación pasa de azul frío a un **resplandor ámbar cálido reflejado en el mar**.

- **16.5s – 21.0s (Micro-respiro en `16.5s` → Giro final y paz):**
  - Exacto en `16.5s`: plano general amplio con cámara elevándose suavemente sobre el mar.
  - Atrás, en la niebla azul fría, se ve la lancha cómoda **detenida y apagada sin haber cruzado la tormenta**; adelante, el bote pequeño de nuestro stickman *Kintsugi* avanza sereno sobre **aguas calmas doradas** reflejando el amanecer.
  - Texto final en 2 golpes sincronizados al beat (`17.0s` y `18.8s`):
    `EL MAR NUNCA SE CALMÓ.`
    `TÚ APRENDISTE A NAVEGARLO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO
1. Verifica con `ffprobe` (1080x1920, 21s, H.264 `yuv420p`, AAC 192 kbps) y confirma en la curva RMS la caída en `8.5s`, el drop de +16 dB en `9.0–9.5s` y el micro-respiro en `16.5s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_piloto_11_es.jpg`) e inspecciónala visualmente para confirmar:
   - Que el agua oscura con reflejos dorados, la ola gigante, el remo soldado en oro Kintsugi y el amanecer final se ven cinematográficos y nítidos.
   - Que se entiende **100% sin leer** la historia completa.
   - Tildes perfectas (`CALMÓ`, `TÚ`) y márgenes seguros de TikTok.
3. Guarda los scripts en `piloto_11/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
