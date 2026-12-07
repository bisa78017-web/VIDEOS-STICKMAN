# Reglas extra (feedback del usuario, 2026-12-07)

Se aplican a **todos** los videos de la cola, además de las 6 reglas T2 que trae cada prompt.

7. **Entornos más ricos.** Nada de fondos vacíos o planos. Cada plano tiene capas de profundidad:
   - primer plano, plano medio y fondo lejano;
   - arquitectura o paisaje con detalle (montañas, ciudad, columnas, mobiliario, cables, señales);
   - partículas, niebla, texturas y props coherentes con la historia.
8. **Caminatas de perfil, nunca "de espaldas caminando de lado".** El stickman es 2D: su ciclo de caminar es de perfil.
   - Cuando camina, la cámara se pone a su lado y lo mira de perfil, o en 3/4 a lo sumo (entre 45° y 90° respecto a la dirección de marcha).
   - La cámara puede orbitar despacio de un lado a otro, pero sin pasar por detrás de él.
   - Prohibido el plano desde atrás con él alejándose hacia el fondo mientras sus piernas dan zancadas laterales.
   - Si la historia pide verlo ir hacia el horizonte, la cámara va de lado y el horizonte queda en la dirección de la marcha (o se usa su sombra gigante proyectada, también de perfil).
9. **Cero clipping: nada atraviesa nada.**
   - **Personajes sentados o apoyados:** el plano 2D del personaje se adelanta hacia la cámara (`pull`), para que la silla o la mesa no le corten piernas ni brazos.
   - **Siluetas y sprites:** apoyan los pies en el suelo y se sientan en algo real (taburete, silla, banco). No se hunden en el suelo ni en las paredes, y no se cruzan con los muebles.
   - **Objetos físicos (fichas, bloques, escombros):** colisión real (por ejemplo, SAT 2D en su sección). Se apoyan unos en otros o aterrizan en el suelo, nunca se atraviesan.
   - **Verificación:** en cada plano, revisar stills a resolución completa (recortes ampliados) en los momentos de contacto antes del render final.
