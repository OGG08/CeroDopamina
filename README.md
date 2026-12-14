# DOPAMINA CERO: Reto en pareja

Aplicación web full-stack (PWA mobile-first) de seguimiento gamificado en pareja con estética **Spider-Verse / Dark Neon Red** (`#09090B`, `#141418`, `#E11D48` / `#FF2A54`).

> **MENOS SCROLL, MÁS VIDA**

## Características implementadas
- **Acceso rápido en pareja**: código de sala compartida (por defecto `SPIDER-01` en modo demo) y selector de perfil **Jugador 1 / Jugador 2**.
- **Modo Local / Demo automático**: si aún no configuras Supabase, la app funciona en el navegador con `localStorage` y pruebas de ejemplo.
- **Dashboard de 5 Niveles y XP**:
  1. Despertar (`0–13 XP`)
  2. Disciplina (`14–27 XP`)
  3. Control (`28–41 XP`)
  4. Reconexión (`42–55 XP`)
  5. Maestros (`56 XP`)
  - Meta semanal del 90% (`51 XP` de `56 XP`).
  - Bonus de racha (`+5 XP`) al cumplir los 7 días sin faltas y penalización (`-5 XP`) por prueba reportada.
- **Matriz semanal interactiva (LUN–DOM)**: selector de semanas, las 6 misiones diarias (`8 XP/día`, `56 XP/semana`) y modal rápido para subir foto/captura obligatoria y comentario.
- **Muro de pruebas y validación mutua**: galería en tiempo real con botones de **Validar prueba** y **Reportar (-5 XP)** junto a las reglas del reto.
- **Reflexión semanal y Recompensas**: formulario compartido de 5 preguntas (con selector numérico `1–10`) y panel de recompensas que se desbloquea cuando ambos alcanzan `51 XP`, con opción de añadir recompensas personalizadas.

## 1. Configurar Supabase
1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre el **SQL Editor** de tu proyecto, pega el contenido de [`schema.sql`](./schema.sql) y ejecútalo.
   - Esto crea las tablas `rooms`, `mission_proofs`, `weekly_reflections`, `rewards`, habilita **Realtime** y crea el bucket público `proofs`.
3. Copia `.env.example` a `.env` en la raíz del proyecto y rellena tus claves (**Project Settings → API**):

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-public-key
```

## 2. Ejecutar en local
```bash
npm install
npm run dev
```

## 3. Subir a GitHub desde Visual Studio
1. Abre la carpeta `dopamina-cero` en Visual Studio / VS Code.
2. En la pestaña **Control de código fuente (Git)**, inicializa el repositorio si aún no lo está, haz commit de los archivos (`.env` está ignorado en `.gitignore`) y pulsa **Publicar rama / Push** hacia tu repositorio de GitHub.
