# RR Skills Hub

Catálogo de skills RR ALIADOS con asistente IA y tendencias de mercado.

**Stack:** Vite + React 19 + Tailwind + TypeScript

## Deploy (Vercel)

```bash
npm install
npm run build
vercel deploy --prod
```

### Variables de entorno (Vercel)

| Variable | Uso |
|----------|-----|
| `VITE_OPENAI_API_KEY` | API key para el asistente (opcional si el usuario ingresa la suya) |
| `VITE_OPENAI_MODEL` | Modelo OpenAI (default: `gpt-4o-mini`) |

## Desarrollo local

```bash
npm install
npm run dev
```

Copia `.env.example` a `.env.local` si necesitas probar el asistente IA.

## Origen

Exportado desde Kimi Pages y migrado a Vercel para el ecosistema RR ALIADOS.
