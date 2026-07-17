# RR Skills Orchestrator

---

## PARTE 1: QUE ES Y PARA QUE SE USA

### Descripcion

Meta-skill orquestadora para RR Skills Hub. Es la skill central que conecta tu equipo, tus proyectos y el catalogo completo de skills. Un solo comando activa todo el ecosistema: entiende tu proyecto, consulta el Asistente de Prompts, descarga las skills necesarias y las marca como guardadas.

### Como se activa

```
/use skill rr-skills-orchestrator
```

### Flujo completo

1. **Al abrir la pagina**: Pide nombre del chat/proyecto
2. **Contexto del equipo**: Pregunta si usar equipo guardado o nuevo
3. **Entrevista estructurada**: 8 preguntas clave sobre el proyecto
4. **Consulta al Asistente**: Envía el contexto al Asistente de Prompts
5. **Recomendaciones**: El asistente entrega skills recomendadas
6. **Descarga automatica**: Genera .skill, agrega al catálogo, marca como guardada
7. **Estado visual**: Panel de estado muestra progreso en tiempo real

### Capacidades

- **Gestión de equipo**: Guarda contexto completo del proyecto y equipo
- **Consulta inteligente**: Integración directa con el Asistente de Prompts
- **Descarga automática**: Genera archivos .skill, MD docs, actualiza catálogo
- **Marcado visual**: Badge "GUARDADA" en skills instaladas
- **Persistencia**: Todo en localStorage, nada se pierde
- **Multi-proyecto**: Soporte para múltiples proyectos históricos

### Para que se usa

- Al empezar un nuevo proyecto y no saber qué skills necesitás
- Cuando querés que todo el equipo tenga las mismas skills
- Para mantener un registro de skills usadas por proyecto
- Para automatizar la descarga e instalación de skills
- Como punto de entrada a todo el ecosistema RR Skills Hub

---

## PARTE 2: COMO DESCARGAR E INSTALAR

### Kimi

```
/use skill rr-skills-orchestrator
```

Pasos:
1. `/use skill rr-skills-orchestrator`
2. Ingresá nombre del chat/proyecto
3. Elegí: usar equipo guardado o configurar uno nuevo
4. Si es nuevo, respondé las 8 preguntas de la entrevista
5. El orquestador consulta el Asistente de Prompts automáticamente
6. Recibís lista de skills recomendadas
7. Confirmás para descargar todas o seleccionar manualmente
8. El orquestador descarga, instala y marca cada skill
9. Revisá el panel de estado en la página web

### Comandos disponibles

| Comando | Acción |
|---------|--------|
| `/use skill rr-skills-orchestrator` | Activar la skill |
| `cambiar equipo` | Rehacer la entrevista |
| `ver skills guardadas` | Listar skills del proyecto actual |
| `descargar [skill-id]` | Descargar una skill específica |
| `descargar todas` | Descargar todas las recomendadas |
| `marcar guardada [skill-id]` | Marcar como guardada sin instalar |
| `nuevo proyecto` | Empezar proyecto nuevo |
| `ver proyecto` | Mostrar contexto actual |

### OpenCode

```
Activa el orquestador:

1. Ejecuta: /use skill rr-skills-orchestrator
2. Ingresa nombre del chat/proyecto
3. Configura contexto del equipo (o carga guardado)
4. El orquestador consulta el Asistente de Prompts
5. Recibe lista de skills recomendadas
6. Descarga e instala cada skill automaticamente
7. Marca todas como guardadas en la UI
```

---

### Persistencia en localStorage

| Key | Contenido |
|-----|-----------|
| `rr-orchestrator-chat-name` | Nombre del chat/proyecto |
| `rr-orchestrator-team-context` | Contexto completo del equipo |
| `rr-orchestrator-saved-skills` | IDs de skills guardadas |
| `rr-orchestrator-install-log` | Log de instalaciones |
| `rr-orchestrator-projects` | Proyectos históricos |

---

*Skill creada por RR ALIADOS S.A.S para RR Skills Hub*
*Documentación generada por RR Skills Hub — RR ALIADOS S.A.S*
*"Con las manos en el fuego"*
*Fecha: 12/7/2026*

---

<div align="center">

**Documento generado por RR Skills Hub**
*Herramienta oficial de RR ALIADOS S.A.S*
*Fecha: 12/7/2026*

![Firma](https://yvapiyrswankg.kimi.page/assets/firma-santiago.png)

**Santiago Rueda Rueda**
CEO & Fundador — RR ALIADOS S.A.S
*"Con las manos en el fuego"*

[www.rraliados.com](https://www.rraliados.com) | [Instagram](https://instagram.com/rraliados) | [LinkedIn](https://linkedin.com/company/rraliados)

---

</div>
