// In dev the Vite proxy forwards /assistant to the host; in Docker, nginx does (ASSISTANT_URL).
export const ASSISTANT_BASE_URL = import.meta.env.VITE_ASSISTANT_URL ?? '/assistant'

// Baked in at build time: the panel can ship before the assistant host is deployed.
export const ASSISTANT_ENABLED = import.meta.env.VITE_ASSISTANT_ENABLED === 'true'

// The host validates it too (and answers 400 with its own message); this only stops typing past it.
export const MAX_QUESTION_LENGTH = 1000

export const ASSISTANT_SUGGESTIONS = [
  '¿Dónde estamos perdiendo más tiempo esta semana?',
  '¿Qué repartos tardan más en planta?',
  '¿A qué hora se nos amontonan los camiones?',
] as const

export const ASSISTANT_COPY = {
  title: 'Asistente LOOP',
  subtitle: 'Preguntá sobre la operación',
  launcher: 'Abrir asistente',
  close: 'Cerrar asistente',
  newConversation: 'Nueva conversación',
  placeholder: 'Escribí tu pregunta…',
  send: 'Enviar pregunta',
  stop: 'Detener respuesta',
  emptyTitle: '¿Qué querés saber?',
  emptyHint: 'Respondo con los datos de LOOP. Podés empezar por alguna de estas:',
  thinking: 'Pensando…',
  partial: 'Respuesta parcial: alcancé el límite de consultas para esta pregunta.',
  cancelled: 'Respuesta detenida.',
  connectionError: 'No pudimos conectar con el asistente. Probá de nuevo en unos minutos.',
  interrupted: 'Se cortó la conexión con el asistente antes de terminar la respuesta.',
} as const
