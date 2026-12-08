

## 50. Temporada 5 · E05: ¡HAZ QUE SE TRAGUEN CADA DUDA! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e05/`)

- **Archivos:**
  - Vídeo: `output/s5_e05_traguen_cada_duda_es.mp4` (43.8 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e05_es.jpg`.
- **Voz:** `voces_t5/s5_e05_voz.mp3` (42.60 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «35 - Close Eyes (Instrumental)» [T5 Punk], en dos tramos empalmados.
  - **Tramo A** (archivo 7.93 s en adelante): el corte propio del tema coincide con el silencio seco, y su golpe salvaje cae exacto en el drop de 12.07 s.
  - **Tramo B** (desde 29.52 s del vídeo): la subida llena la pausa, y el segundo golpe cae exacto en el clímax de 30.23 s («¡Calla la boca!»).
  - La voz queda siempre 8.7–9.1 dB por encima.
  - Pausas −15.4..−17.4 dB.
  - Silencio seco a −40 dB entre 11.45 y 12.02 s.
  - Último segundo −12 dB.
- **Paleta:** negro escenario `#08070D`, violeta eléctrico `#8A2BE2`, lima ácido `#C8FF00`, rojo furia `#FF1F3D`, crema `#F4EFEA`, oro `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en lima, rojo o violeta.
  - Burlas en serif cursiva dentro de burbujas de comentario crema/gris con ícono rojo.
  - Medidor `[ COMBUSTIBLE: 100% ]` → `300%` → `[ OVERDRIVE · 1000% ]`.
  - Insignia `[ MODO ANIMAL ]`.
  - El texto nunca tapa una cabeza y siempre queda dentro de la zona segura.
- **Decorados 3D:**
  - **Sala underground:** pared de ladrillo con pintadas, tarima, columnas de amplis, truss con 7 focos y haces de luz violeta/lima/rojo que barren, humo y cables por el suelo.
  - **Burlas:** seis siluetas grises en semicírculo lo señalan riéndose.
  - **Caldera punk:** boca al rojo, aros violeta remachados, tuberías, manómetros y engranajes de colores que aceleran al máximo en el OVERDRIVE.
  - **El taller:** torre de 92 bloques luminosos (oro, violeta, lima, rojo) que crece nivel a nivel hasta un rascacielos.
- **Pósters 2D:**
  - Plano detalle de la media sonrisa rebelde con los ojos encendiéndose en lima.
  - Lima/negro con el bidón vertiendo fuego violeta/rojo.
  - Crema con la torre de comentarios tóxicos tachada con una X roja mientras él pasa de perfil hacia su taller.
  - Plano detalle `SHHH` con el dedo en los labios.
  - Negro/rojo/lima con él en la cima de su obra y aura kintsugi.
- **Física y cámara (reglas 7–9):**
  - La tarjeta «estás loco» va en su mano y sale en arco hasta la boca de la caldera.
  - La puerta gris se parte de una patada, y sus dos mitades vuelan girando al fuego.
  - Con la onda expansiva, las siluetas burlonas y las tarjetas de duda salen despedidas en parábola con gravedad.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–9.26 s | Sala underground: él sostiene su idea luminosa; las siluetas lo señalan riéndose; burbujas «jajaja», «estás loco», «1 semana máximo» | Murmullo y risas |
| 9.26–12.07 s | Plano detalle: media sonrisa rebelde, ojos en lima ácido | Silencio seco (−40 dB) |
| 12.07–14.40 s | Drop: póster lima/negro, bidón que vierte fuego, ¡ÚSALO COMO GASOLINA! | Ignición |
| 14.40–23.65 s | Caldera: tira la tarjeta «estás loco» (flash crema), parte la puerta y la arroja; la máquina ruge en OVERDRIVE | Llamaradas, motor |
| 23.65–30.23 s | Torre de comentarios tóxicos; él pasa de perfil hacia su taller; X roja | X seca (28.0 s) |
| 30.23–31.40 s | Plano detalle SHHH, ojos lima | Shhh |
| 31.40–33.46 s | Trabaja como un animal: bloques luminosos; `[ MODO ANIMAL ]` | Bloques |
| 33.46–39.78 s | La obra crece hasta un rascacielos; la onda expansiva barre siluetas y dudas | Onda expansiva (36.5 s) |
| 39.78–43.8 s | En la cima con aura kintsugi; `CERO EXPLICACIONES` / `QUE SE TRAGUEN CADA DUDA` | Golpe final (42.6 s) |

**Mezcla (QC sobre el MP4):** voz −14.0 LUFS; música bajo la voz −24.6..−26.9 dB (la voz 8.4–9.2 dB por encima); mezcla −13.1 LUFS, pico real −1.9 dBFS; SFX clave en su sitio (ignición 12.14 s, onda 36.52 s, golpe final 42.61 s).

```bash
cd s5_e05
npm install
python3 audio.py                      # voz -14 LUFS, música empalmada con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,5,10.5,13,15,17.3,21.5,28.4,30.6,34.5,36.7,43.2
node render.cjs                       # -> output/s5_e05_traguen_cada_duda_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e05_es.jpg
```
