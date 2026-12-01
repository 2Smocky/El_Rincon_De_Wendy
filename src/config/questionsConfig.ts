export type QuestionChapterId = 'memory' | 'present' | 'healing' | 'future';

export interface CoupleQuestion {
  id: number;
  chapterId: QuestionChapterId;
  chapterLabel: string;
  prompt: string;
  choices: readonly [string, string, string, string];
  notePlaceholder: string;
  talkPrompt: string;
}

export interface EmpathyReaction {
  id: string;
  emoji: string;
  label: string;
}

export const EMPATHY_REACTIONS: readonly EmpathyReaction[] = [
  { id: 'hug', emoji: '🫂', label: 'Te abrazo' },
  { id: 'heart', emoji: '❤️', label: 'Me llegó al corazón' },
  { id: 'talk', emoji: '💬', label: 'Hablemos más' },
  { id: 'grow', emoji: '🌱', label: 'Quiero mejorar' },
];

export const COUPLE_QUESTIONS: readonly CoupleQuestion[] = [
  {
    id: 1,
    chapterId: 'memory',
    chapterLabel: 'Capítulo I · Mirar atrás sin herirnos',
    prompt:
      'Al recordar discusiones o momentos difíciles, ¿qué sientes hoy al traerlos a la memoria?',
    choices: [
      'Todavía duele un poco',
      'Me ayuda a no repetir errores',
      'Prefiero soltarlo y mirar adelante',
      'Siento que ya sanó bastante',
    ],
    notePlaceholder: 'Si quieres, cuéntale qué sientes cuando piensas en eso hoy...',
    talkPrompt:
      '¿Qué necesita ese recuerdo de los dos hoy para dejar de pesar y volverse aprendizaje?',
  },
  {
    id: 2,
    chapterId: 'memory',
    chapterLabel: 'Capítulo I · Mirar atrás sin herirnos',
    prompt:
      '¿Crees que para estar bien necesitamos recordar cada detalle del pasado, o hay cosas que es más sano perdonar y dejar ir?',
    choices: [
      'Recordar para aprender',
      'Soltar lo que ya pesó demasiado',
      'Hablarlo una última vez y cerrar',
      'Aprender sin volver a reprochar',
    ],
    notePlaceholder: '¿Qué vale la pena guardar y qué prefieres soltar con amor?',
    talkPrompt:
      'Díganse con sinceridad qué cosas del pasado ya quieren dejar descansar para empezar livianos.',
  },
  {
    id: 3,
    chapterId: 'memory',
    chapterLabel: 'Capítulo I · Mirar atrás sin herirnos',
    prompt:
      'De nuestra historia desde el 14 de agosto, ¿qué momento bonito te demuestra que sí valemos la pena?',
    choices: [
      'Nuestras risas y complicidad',
      'Cómo nos cuidamos en lo difícil',
      'La paz de estar juntos',
      'El amor que resistió la distancia',
    ],
    notePlaceholder: 'Escribe ese recuerdo o detalle que siempre te hace sonreír...',
    talkPrompt:
      'Compartan ese instante exacto que les recuerda por qué siguen eligiéndose.',
  },
  {
    id: 4,
    chapterId: 'present',
    chapterLabel: 'Capítulo II · ¿Nuestra historia va mejorando?',
    prompt:
      'Si comparas nuestras tormentas pasadas con cómo estamos hoy, ¿sientes que nuestra historia va mejorando?',
    choices: [
      'Sí, mucho más sanos',
      'Mejorando paso a paso',
      'A veces cuesta, pero queremos',
      'Necesitamos cuidarnos más hoy',
    ],
    notePlaceholder: '¿En qué notas que hemos crecido o en qué debemos cuidarnos más?',
    talkPrompt:
      'Sin juzgarse, cuenten qué cambio positivo han notado el uno en el otro últimamente.',
  },
  {
    id: 5,
    chapterId: 'present',
    chapterLabel: 'Capítulo II · ¿Nuestra historia va mejorando?',
    prompt:
      'Cuando hoy aparece un malentendido o el cansancio, ¿qué te ayuda más a sentirte escuchado/a y seguro/a?',
    choices: [
      'Un abrazo antes de discutir',
      'Hablar con calma sin subir el tono',
      'Que me escuches sin interrumpir',
      'Tomar un respiro y volver con amor',
    ],
    notePlaceholder: 'Cuéntale qué gesto pequeño te devuelve la calma en medio del enojo...',
    talkPrompt:
      'Acuerden una señal o frase de cariño para frenar una discusión antes de herirse.',
  },
  {
    id: 6,
    chapterId: 'present',
    chapterLabel: 'Capítulo II · ¿Nuestra historia va mejorando?',
    prompt:
      'En este momento de nuestra relación, ¿qué tan cuidado/a y elegido/a te sientes?',
    choices: [
      'Muy amado/a y en paz',
      'Bien, con detalles por cuidar',
      'Con algunas dudas, necesito cercanía',
      'Quiero que volvamos a sentirnos cerca',
    ],
    notePlaceholder: '¿Qué detalle de estos días te haría sentir aún más abrazado/a?',
    talkPrompt:
      'Escúchense con ternura: ¿qué necesita cada uno hoy para sentirse tranquilo y amado?',
  },
  {
    id: 7,
    chapterId: 'healing',
    chapterLabel: 'Capítulo III · Reconciliación sincera',
    prompt:
      'Si pudieras pedir perdón hoy por una actitud tuya del pasado sin orgullo de por medio, ¿por qué sería?',
    choices: [
      'Por el orgullo o el silencio',
      'Por palabras dichas desde el enojo',
      'Por no escuchar con paciencia',
      'Por dudar en vez de confiar',
    ],
    notePlaceholder: 'Escribe aquí tu perdón más honesto y desde el corazón...',
    talkPrompt:
      'Tómense un segundo para decir “te perdono y también te pido perdón” mirándose con calma.',
  },
  {
    id: 8,
    chapterId: 'healing',
    chapterLabel: 'Capítulo III · Reconciliación sincera',
    prompt:
      '¿Qué herida o miedo viejo te gustaría que hoy dejáramos de cargar en nuestra mochila?',
    choices: [
      'Miedo a repetir peleas pasadas',
      'Miedo a la distancia',
      'Guardar cosas en silencio',
      'Sentir que no nos entendemos',
    ],
    notePlaceholder: '¿Qué peso quieres soltar hoy para caminar más ligeros juntos?',
    talkPrompt:
      '¿Cómo pueden ayudarse cuando reaparezca ese miedo, sin atacarse ni alejarse?',
  },
  {
    id: 9,
    chapterId: 'healing',
    chapterLabel: 'Capítulo III · Reconciliación sincera',
    prompt:
      '¿Qué es algo que admiras de cómo tu pareja ha luchado o intentado mejorar por los dos?',
    choices: [
      'Su paciencia y ganas de seguir',
      'Que no se rindió en la distancia',
      'Su forma de demostrar cariño',
      'Su valentía para hablar con verdad',
    ],
    notePlaceholder: 'Reconócele eso bonito que a veces damos por sentado y vale oro...',
    talkPrompt:
      'Díganse en voz alta algo que agradecen profundamente de haber seguido juntos.',
  },
  {
    id: 10,
    chapterId: 'future',
    chapterLabel: 'Capítulo IV · Seguir mejorando juntos',
    prompt:
      '¿Qué regla de oro nos ayudaría a que ninguna pelea vuelva a alejarnos?',
    choices: [
      'Nunca irnos a dormir peleados',
      'Hablar desde el cariño, no el reproche',
      'Recordar que somos el mismo equipo',
      'Pedir pausa antes de herirnos',
    ],
    notePlaceholder: 'Si quieren ajustar esa regla a su manera, escríbela aquí...',
    talkPrompt:
      'Elijan hoy su regla de oro oficial para cuidarse cuando llegue cualquier tormenta.',
  },
  {
    id: 11,
    chapterId: 'future',
    chapterLabel: 'Capítulo IV · Seguir mejorando juntos',
    prompt:
      '¿Qué hábito nuevo te gustaría construir desde hoy para hacer crecer nuestra historia?',
    choices: [
      'Más charlas sinceras sin pantallas',
      'Más citas solo para los dos',
      'Agradecernos algo cada día',
      'Celebrar cada pequeño avance',
    ],
    notePlaceholder: 'Describe cuándo y cómo les gustaría empezar este hábito esta semana...',
    talkPrompt:
      'Comprométanse con un primer paso concreto que puedan cumplir esta misma semana.',
  },
  {
    id: 12,
    chapterId: 'future',
    chapterLabel: 'Capítulo IV · Seguir mejorando juntos',
    prompt:
      'Después de responder esto juntos hoy, ¿qué mensaje le dejas a nuestra historia para lo que viene?',
    choices: [
      'Seguimos eligiéndonos con más amor',
      'Lo mejor apenas comienza',
      'Sanamos el pasado y miramos adelante',
      'Contigo siempre vale la pena intentar',
    ],
    notePlaceholder: 'Dedícale unas palabras finales para sellar esta reconciliación...',
    talkPrompt:
      'Cierren este momento con un abrazo largo o una promesa sencilla para hoy.',
  },
];
