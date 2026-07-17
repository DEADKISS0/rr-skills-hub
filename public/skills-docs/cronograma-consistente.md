# Cronograma Consistente

---

## PARTE 1: QUE ES Y PARA QUE SE USA

### Descripcion

Genera cronogramas de proyecto y calendarios editoriales consistentes usando aritmetica de calendario real (nunca calculos manuales). Perfecta para timelines, calendarios de contenido, roadmaps y lineas de entregas que abarquen semanas o meses con entregables recurrentes. Usa un script de Python con aritmetica de calendario real (datetime + calendar) para garantizar precision total.

### Categoria

planning

### Popularidad

- **Instalaciones:** RR ALIADOS
- **Tendencia:** HOT
- **Fuente:** RR ALIADOS S.A.S
- **URL:** https://www.rraliados.com

### Flujo de Uso

1. **Entrevista:** Reune datos del proyecto (fecha inicio, duracion, entregables, cadencia, dias de grabacion/entrega).
2. **Configuracion:** Arma un JSON con las respuestas siguiendo el formato del script.
3. **Ejecucion:** Corre `python3 scripts/generar_cronograma.py config.json` — nunca calcules fechas manualmente.
4. **Revision:** Lee las advertencias del script antes de mostrar el resultado.
5. **Presentacion:** Muestra la tabla cronologica con conteos por entregable y confirma con el usuario.
6. **Ajustes:** Edita el config y vuelve a correr el script para cualquier cambio.

### Para que se usa

- **Calendarios editoriales:** Planifica contenido para redes sociales (reels, posts, historias, carruseles) con fechas precisas.
- **Roadmaps de proyecto:** Lineas de tiempo con hitos, revisiones y entregas.
- **Cronogramas de entrega:** Cualquier proyecto con entregables recurrentes (blogs, videos, newsletters).
- **Planificacion de campanas:** Campanas de marketing con multiples piezas de contenido.

### Caracteristicas clave

- **Aritmetica de calendario real:** Usa `datetime` + `calendar` de Python — nunca pierde la cuenta.
- **Manejo de festivos:** Bloquea fechas especificas (festivos, vacaciones, fechas comprometidas).
- **Offsets de entrega:** Configura cuando la entrega cae en semana distinta a la grabacion.
- **Exportacion flexible:** Markdown (tabla), CSV (para Sheets/Notion/Excel), o JSON.
- **Advertencias inteligentes:** Detecta inconsistencias como "grabacion despues de la entrega".
- **Meses calendario reales:** 6 meses = 6 meses calendario, no 24 semanas aproximadas.

---

## PARTE 2: COMO DESCARGAR E INSTALAR

### Origen

- **Fuente original:** RR ALIADOS S.A.S
- **URL:** https://www.rraliados.com
- **Creada por:** El usuario para RR ALIADOS

### Kimi

```
/skill install cronograma-consistente

Genera cronogramas consistentes:
- Aritmetica de calendario real (nunca manual)
- Calendarios editoriales y de contenido
- Roadmaps y lineas de entrega
- Entregables recurrentes con fechas precisas
- Exporta a Markdown, CSV o JSON
- Maneja festivos y fechas bloqueadas
```

Pasos:
1. `/skill install cronograma-consistente`
2. Responde la entrevista estructurada (fecha inicio, duracion, entregables, cadencia)
3. La skill arma el config JSON y ejecuta el script Python
4. Recibe tu cronograma en tabla Markdown con conteos por entregable
5. Solicita ajustes o exporta a CSV/JSON si lo necesitas

### OpenCode

```
Crea cronogramas de proyecto consistentes:

1. Define alcance (fecha inicio, duracion, entregables)
2. Establece cadencia para cada tipo de entregable
3. Especifica dias de grabacion y entrega
4. Ejecuta el script Python con aritmetica de calendario real
5. Exporta a tabla Markdown, CSV o JSON
6. Revisa advertencias y ajusta si es necesario
```

Pasos:
1. Describe tu proyecto y entregables
2. Proporciona fecha de inicio y duracion exactas
3. Especifica cadencia y dias de la semana para cada entregable
4. Indica festivos o fechas bloqueadas si los hay
5. Recibe el cronograma generado con precision de calendario real

---

### Formato del config JSON

```json
{
  "fecha_inicio": "2026-07-15",
  "duracion_meses": 3,
  "fechas_bloqueadas": ["2026-08-17", "2026-10-12"],
  "entregables": [
    {
      "nombre": "Reel",
      "ocurrencias": [
        {"dia_grabacion": "lunes", "dia_entrega": "martes", "semanas_offset_entrega": 0},
        {"dia_grabacion": "miercoles", "dia_entrega": "jueves", "semanas_offset_entrega": 0},
        {"dia_grabacion": "viernes", "dia_entrega": "lunes", "semanas_offset_entrega": 1}
      ]
    },
    {
      "nombre": "Blog",
      "ocurrencias": [
        {"dia_grabacion": "martes", "dia_entrega": "viernes", "semanas_offset_entrega": 0}
      ]
    }
  ],
  "hitos": [
    {"nombre": "Kickoff", "offset_dias": 0},
    {"nombre": "Revision media", "offset_dias": 45}
  ]
}
```

---

*Skill creada por el usuario para RR ALIADOS S.A.S*
*Documentacion generada por RR Skills Hub — RR ALIADOS S.A.S*
*"Con las manos en el fuego"*
*Fecha: 7/9/2026*

---

<div align="center">

**Documento generado por RR Skills Hub**
*Herramienta oficial de RR ALIADOS S.A.S*
*Fecha: 7/9/2026*

![Firma](https://yvapiyrswankg.kimi.page/assets/firma-santiago.png)

**Santiago Rueda Rueda**
CEO & Fundador — RR ALIADOS S.A.S
*"Con las manos en el fuego"*

[www.rraliados.com](https://www.rraliados.com) | [Instagram](https://instagram.com/rraliados) | [LinkedIn](https://linkedin.com/company/rraliados)

---

</div>
