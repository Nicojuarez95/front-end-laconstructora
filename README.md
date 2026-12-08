# La Constructora · Panel de gestión (v2)

Next.js 15 + Tailwind. Producción: https://laconstructora-gestion.vercel.app

- `/login`: ingreso por usuario. El menú cambia según el rol (admin, administración, depósito).
- `/dashboard/...`: secciones del panel.
- `/obra/<token>`: portal del encargado de obra, sin login y pensado para el celular.

## Local
```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```
