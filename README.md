# AgentIG

Bots con IA que responden los DMs de Instagram de un negocio. Cada negocio conecta su cuenta, describe su negocio (texto y documentos), elige el modelo (Groq gratis o su propia API key de OpenAI, Claude o Gemini) y lo activa.

Stack: Next.js 16 · Supabase (Auth, Postgres, Storage) · Vercel AI SDK · Instagram API with Instagram Login.

## Configuración

### 1. Supabase
1. Crea un proyecto en supabase.com.
2. En **SQL Editor**, ejecuta `supabase/migrations/0001_init.sql`.
3. En **Authentication → URL Configuration**, agrega `http://localhost:3000/auth/callback` (y luego la URL de producción) a Redirect URLs.
4. Opcional: activa Google en **Authentication → Providers**.

### 2. Groq
Crea una API key gratis en console.groq.com.

### 3. Meta / Instagram
1. En developers.facebook.com, en tu app, agrega el producto **Instagram → API setup with Instagram login**.
2. Copia el **Instagram app ID** y el **Instagram app secret**.
3. En **Business login settings**, agrega el redirect `{NEXT_PUBLIC_APP_URL}/api/instagram/oauth`.
4. En **Webhooks**: callback URL `{NEXT_PUBLIC_APP_URL}/api/instagram/webhook`, verify token = `META_WEBHOOK_VERIFY_TOKEN`, y suscríbete al campo `messages`.
5. Mientras la app esté en modo desarrollo, solo funcionan las cuentas de Instagram agregadas como testers en **App roles**.

### 4. Local
```bash
cp .env.example .env.local   # completa los valores
pnpm install
pnpm dev
```
Meta necesita una URL pública HTTPS para el webhook y el OAuth. En local, usa un túnel:
```bash
cloudflared tunnel --url http://localhost:3000
```
y pon la URL del túnel en `NEXT_PUBLIC_APP_URL` y en la configuración de Meta.

### 5. Deploy en Vercel
Importa el repo en vercel.com, copia las variables de `.env.local` (con `NEXT_PUBLIC_APP_URL` = tu dominio de Vercel) y actualiza las URLs en Meta y Supabase.

### 6. Prueba gratis (`/prueba`)
1. Ejecuta `supabase/migrations/0007_demo_claims.sql` en **SQL Editor**.
2. Pon en `DEMO_IG_ACCOUNT_ID` el id de la cuenta de Instagram de demostración (tabla `ig_accounts`).
3. Define `CRON_SECRET` en Vercel: el cron diario `/api/cron/clean-demo` borra las pruebas vencidas.
4. Configura un SMTP propio en **Authentication → Emails**: el correo por defecto de Supabase permite muy pocos envíos por hora.

## Antes de abrirlo al público
- **App Review de Meta**: solicita `instagram_business_basic` e `instagram_business_manage_messages`, completa la verificación de negocio y publica una política de privacidad.
- **Vercel Hobby** es solo para uso no comercial; al cobrar, pasa a Pro.
- **Supabase free** pausa el proyecto tras una semana sin actividad.
