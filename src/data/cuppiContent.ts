import { ChallengeCategory, MoodKey, RelationshipType } from '../types';

export const ASSETS = {
  appIcon: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_9.41.31_PM_c27e3a26.jpeg',
  welcomeHearts: '/src/assets/images/cuppi_welcome_hearts_1796181074244.jpg',
  togetherMode: '/src/assets/images/cuppi_together_mode_1796181074693.jpg',
  memorySunset: '/src/assets/images/cuppi_memory_sunset_1796181075448.jpg',
  memoryHands: '/src/assets/images/cuppi_memory_hands_1796181075481.jpg',
  emotionalCalm: '/src/assets/images/cuppi_emotional_calm_1796181075675.jpg',
} as const;

export const AVATAR_COLORS = [
  '#FF4D8D',
  '#8B5CF6',
  '#0EA5E9',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#6366F1',
] as const;

export interface MoodDefinition {
  key: MoodKey;
  label: string;
  emoji: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentHex: string;
  careTip: string;
}

export const MOOD_DEFINITIONS: MoodDefinition[] = [
  {
    key: 'feliz',
    label: 'Feliz',
    emoji: '😊',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-900',
    borderClass: 'border-amber-200',
    accentHex: '#F59E0B',
    careTip: 'Comparte esa alegría con una nota o un reto divertido hoy.',
  },
  {
    key: 'enamorado',
    label: 'Con mucho cariño',
    emoji: '🥰',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-900',
    borderClass: 'border-rose-200',
    accentHex: '#FF4D8D',
    careTip: 'Dile algo que admires de esa persona en el chat o en un recuerdo.',
  },
  {
    key: 'tranquilo',
    label: 'Tranquilo',
    emoji: '🌿',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-900',
    borderClass: 'border-emerald-200',
    accentHex: '#10B981',
    careTip: 'Buen momento para una conversación profunda sin prisas.',
  },
  {
    key: 'emocionado',
    label: 'Emocionado',
    emoji: '✨',
    bgClass: 'bg-violet-50',
    textClass: 'text-violet-900',
    borderClass: 'border-violet-200',
    accentHex: '#8B5CF6',
    careTip: 'Aprovecha la energía para jugar Conecta 4, Verdad o Reto o planear algo juntos.',
  },
  {
    key: 'cansado',
    label: 'Cansado',
    emoji: '🌙',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-900',
    borderClass: 'border-sky-200',
    accentHex: '#0EA5E9',
    careTip: 'Baja el ritmo. Un abrazo suave o escuchar música juntos ayuda mucho.',
  },
  {
    key: 'estresado',
    label: 'Estresado',
    emoji: '🌊',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-900',
    borderClass: 'border-orange-200',
    accentHex: '#F97316',
    careTip: 'Prueba el ejercicio de respiración de 1 minuto y pide apoyo claro.',
  },
  {
    key: 'triste',
    label: 'Sensible / Triste',
    emoji: '🤍',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-900',
    borderClass: 'border-indigo-200',
    accentHex: '#6366F1',
    careTip: 'Está bien sentirse así. Pide escucha activa o compañía sin presión.',
  },
];

export const NEED_TAGS = [
  'Un abrazo largo',
  'Que me escuchen',
  'Distraerme jugando',
  'Palabras bonitas',
  'Espacio tranquilo',
  'Reír un rato',
  'Un café o plan suave',
  'Recordar algo bonito',
] as const;

export const EMOTIONAL_PROMPTS = [
  '¿Qué fue lo mejor que te pasó hoy, aunque haya sido algo pequeñito?',
  '¿Hay algo que te tenga pensando demasiado y quieras soltar conmigo?',
  '¿De qué forma te sentirías más acompañado/a esta semana?',
  '¿Qué momento reciente te dio mucha paz?',
  '¿Qué te gustaría agradecerle hoy a tu mente o a tu cuerpo?',
  'Si pudieras dejar una preocupación en pausa por hoy, ¿cuál sería?',
];

export const TRUTH_OR_DARE_CARDS: {
  type: 'Verdad' | 'Reto';
  mood: 'divertido' | 'profundo' | 'romantico';
  text: string;
  forType: RelationshipType | 'ambos';
}[] = [
  // Verdades
  { type: 'Verdad', mood: 'romantico', text: '¿Cuál fue el primer momento en que sentiste que nuestra conexión era especial?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: '¿Qué pequeña costumbre mía te saca siempre una sonrisa aunque no lo diga?', forType: 'ambos' },
  { type: 'Verdad', mood: 'romantico', text: '¿Qué canción te recuerda inmediatamente a nosotros?', forType: 'ambos' },
  { type: 'Verdad', mood: 'profundo', text: '¿Cuál es un sueño pendiente que te gustaría cumplir conmigo este año?', forType: 'ambos' },
  { type: 'Verdad', mood: 'profundo', text: '¿Qué es lo que más admiras de nuestra relación o amistad hoy?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: 'Si pudiéramos teletransportarnos ahora mismo a cualquier lugar, ¿a dónde me llevarías?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: '¿Cuál ha sido la excusa más graciosa que has usado para no salir de casa?', forType: 'ambos' },
  { type: 'Verdad', mood: 'profundo', text: '¿Qué miedo o inseguridad superaste gracias a sentirte apoyado/a?', forType: 'ambos' },
  { type: 'Verdad', mood: 'romantico', text: '¿Qué detalle pequeño mío nunca vas a olvidar?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: '¿Qué manía rara tienes que casi nadie conoce?', forType: 'ambos' },
  { type: 'Verdad', mood: 'profundo', text: '¿Qué aprendizaje importante te dejó el último año de tu vida?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: 'Si hiciéramos una película de nuestra historia, ¿qué género sería y quién actuaría?', forType: 'ambos' },
  { type: 'Verdad', mood: 'romantico', text: '¿En qué momento te sientes más tú mismo/a cuando estás conmigo?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: '¿Cuál es tu gusto culposo musical que cantas a todo pulmón a solas?', forType: 'ambos' },
  { type: 'Verdad', mood: 'profundo', text: '¿Qué palabra te gustaría que definiera nuestros próximos 6 meses?', forType: 'ambos' },
  { type: 'Verdad', mood: 'divertido', text: '¿Qué comida juraste que no te gustaba hasta que la probaste?', forType: 'ambos' },
  // Retos
  { type: 'Reto', mood: 'romantico', text: 'Envía ahora mismo en el chat un mensaje describiendo 3 cosas que agradeces del otro.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Haz tu mejor imitación de cómo reacciona tu persona favorita cuando tiene hambre.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Toma una foto a algo que tengas cerca y explica por qué se parece al otro.', forType: 'ambos' },
  { type: 'Reto', mood: 'romantico', text: 'Escribe una mini carta de 2 frases y guárdala en Recuerdos ahora.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Mírense (o por videollamada) 15 segundos sin reírse. El primero que sonría cumple un deseo.', forType: 'ambos' },
  { type: 'Reto', mood: 'romantico', text: 'Elige la película, comida o plan completo para nuestra próxima cita o salida.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Habla durante los próximos 30 segundos usando solo preguntas o rimas.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Cambia tu estado emocional en Cuppi por una frase súper dramática de telenovela.', forType: 'ambos' },
  { type: 'Reto', mood: 'romantico', text: 'Dile al otro cuál es su superpoder oculto según tú.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Envía 5 emojis en el chat que resuman cómo fue tu día hoy y deja que el otro adivine.', forType: 'ambos' },
  { type: 'Reto', mood: 'divertido', text: 'Inventa un saludo secreto de 3 pasos para cuando nos veamos.', forType: 'ambos' },
  { type: 'Reto', mood: 'profundo', text: 'Comparte una meta personal que quieras lograr este mes para que el otro te anime.', forType: 'ambos' },
];

export const PAIR_QUESTIONS: { category: string; text: string }[] = [
  { category: 'Gustos', text: 'Si tuviéramos una tarde libre sin pantallas, ¿qué plan elegirías?' },
  { category: 'Conexión', text: '¿En qué momento reciente te sentiste más escuchado/a o cuidado/a por mí?' },
  { category: 'Futuro', text: '¿Qué tradición nueva te gustaría que empezáramos este mes?' },
  { category: 'Divertido', text: '¿Qué comida podríamos comer todas las semanas sin cansarnos?' },
  { category: 'Emocional', text: 'Cuando tengo un día pesado, ¿qué es lo que mejor funciona para animarme?' },
  { category: 'Recuerdos', text: '¿Cuál ha sido nuestro momento más gracioso hasta ahora?' },
  { category: 'Gustos', text: '¿Qué regalo pequeño (que no cueste dinero) te hace sentir muy especial?' },
  { category: 'Conexión', text: '¿Qué palabra describe mejor cómo te sientes cuando pasamos tiempo juntos?' },
  { category: 'Futuro', text: 'Si ganáramos un viaje sorpresa este fin de semana, ¿qué tipo de destino elegirías?' },
  { category: 'Divertido', text: '¿Qué serie o videojuego podríamos maratonear sin parar?' },
  { category: 'Emocional', text: '¿Cómo prefieres que te demuestren cariño en los días difíciles?' },
  { category: 'Recuerdos', text: '¿Cuál fue la primera impresión que tuviste de mí?' },
  { category: 'Gustos', text: '¿Tu desayuno ideal de domingo sería dulce o salado, y con qué bebida?' },
  { category: 'Conexión', text: '¿Qué tema de conversación contigo puede durar horas sin aburrirte?' },
  { category: 'Futuro', text: '¿Qué habilidad o hobby divertido te gustaría aprender juntos?' },
  { category: 'Divertido', text: '¿Qué superpoder inútil pero gracioso te gustaría tener?' },
  { category: 'Emocional', text: '¿Qué te da calma instantánea después de una semana larga?' },
  { category: 'Recuerdos', text: '¿Qué foto nuestra es tu favorita y por qué?' },
];

export const WOULD_YOU_RATHER_PROMPTS: {
  category: string;
  question: string;
  optionA: string;
  optionB: string;
}[] = [
  {
    category: 'Aventura',
    question: '¿Qué prefieres para unas vacaciones juntos?',
    optionA: 'Cabaña acogedora en la montaña con fogata',
    optionB: 'Casa frente al mar con atardeceres y música',
  },
  {
    category: 'Superpoder',
    question: 'Si pudieras elegir un poder solo para nosotros:',
    optionA: 'Teletransportarnos al instante cuando nos extrañemos',
    optionB: 'Leer la mente del otro por 10 segundos al día',
  },
  {
    category: 'Plan',
    question: 'Noche perfecta de viernes:',
    optionA: 'Cocinar juntos una receta nueva y ver pelis',
    optionB: 'Salir a caminar, comer algo rico y probar un lugar nuevo',
  },
  {
    category: 'Divertido',
    question: 'Durante una semana completa tendrías que:',
    optionA: 'Cantar todo lo que quieras decir en voz alta',
    optionB: 'Bailar cada vez que suene cualquier música de fondo',
  },
  {
    category: 'Tiempo',
    question: 'Si tuvieras una máquina del tiempo por un día:',
    optionA: 'Volver a revivir nuestro mejor día juntos',
    optionB: 'Ver cómo estaremos dentro de 10 años',
  },
  {
    category: 'Comida',
    question: 'Solo puedes elegir uno para toda la vida:',
    optionA: 'Tacos, hamburguesas o pizza ilimitada',
    optionB: 'Postres, helados y café gourmet ilimitado',
  },
  {
    category: 'Clima',
    question: 'Para pasar el fin de semana:',
    optionA: 'Lluvia afuera, mantita, pelis y bebidas calientes',
    optionB: 'Sol brillante, parque, música y picnic',
  },
  {
    category: 'Mascotas',
    question: 'Si adoptáramos un compañero:',
    optionA: 'Un perrito juguetón que nos saque a pasear',
    optionB: 'Un gatito dormilón y súper cariñoso',
  },
  {
    category: 'Juego',
    question: 'En una competencia entre nosotros:',
    optionA: 'Ganar siempre en juegos de mesa y estrategia',
    optionB: 'Ganar siempre en videojuegos o trivia rápida',
  },
  {
    category: 'Vida',
    question: '¿Qué prefieres recibir de sorpresa?',
    optionA: 'Una carta escrita a mano con todo lo que sientes',
    optionB: 'Un viaje o salida sorpresa planeada sin avisar',
  },
  {
    category: 'Horario',
    question: '¿Cómo disfrutas más el día?',
    optionA: 'Madrugar para ver el amanecer con calma',
    optionB: 'Trasnochar hablando hasta las 3 AM bajo las estrellas',
  },
  {
    category: 'Música',
    question: 'En un viaje largo en carretera:',
    optionA: 'Cantar clásicos y pop a todo volumen',
    optionB: 'Escuchar un podcast de misterio o historias locas',
  },
];

export const COMPATIBILITY_PROMPTS: {
  category: string;
  question: string;
  optionA: string;
  optionB: string;
}[] = [
  { category: 'Comida', question: '¿Pizza o Sushi?', optionA: 'Pizza 🍕', optionB: 'Sushi 🍣' },
  { category: 'Dulce', question: '¿Helado de chocolate o de fruta?', optionA: 'Chocolate 🍫', optionB: 'Fruta 🍓' },
  { category: 'Cine', question: '¿Comedia o Terror/Suspenso?', optionA: 'Comedia 😂', optionB: 'Suspenso 👻' },
  { category: 'Plan', question: '¿Playa o Montaña?', optionA: 'Playa 🏖️', optionB: 'Montaña 🏔️' },
  { category: 'Bebida', question: '¿Café o Té/Matcha?', optionA: 'Café ☕', optionB: 'Té / Matcha 🍵' },
  { category: 'Ritmo', question: '¿Plan improvisado o todo planeado?', optionA: 'Improvisado ⚡', optionB: 'Planeado 📅' },
  { category: 'Música', question: '¿Concierto en vivo o noche tranquila?', optionA: 'Concierto 🎤', optionB: 'Noche tranquila 🕯️' },
  { category: 'Amor/Amistad', question: '¿Abrazos largos o palabras bonitas?', optionA: 'Abrazos 🫂', optionB: 'Palabras bonitas 💌' },
  { category: 'Temporada', question: '¿Invierno con frío o verano con calor?', optionA: 'Invierno ❄️', optionB: 'Verano ☀️' },
  { category: 'Casa', question: '¿Cocinar en casa o pedir domicilio?', optionA: 'Cocinar 👨‍🍳', optionB: 'Domicilio 🛵' },
  { category: 'Viaje', question: '¿Ciudad vibrante o pueblito tranquilo?', optionA: 'Ciudad 🌆', optionB: 'Pueblito 🏡' },
  { category: 'Domingo', question: '¿Dormir hasta tarde o aprovechar la mañana?', optionA: 'Dormir tarde 😴', optionB: 'Mañana activa 🌅' },
];

export const NEVER_HAVE_I_PROMPTS: string[] = [
  'Yo nunca nunca me he quedado dormido/a viendo una película con mi persona favorita.',
  'Yo nunca nunca he stalkeado sin querer una foto de hace años y dado like por error.',
  'Yo nunca nunca he dicho "ya voy saliendo" cuando todavía ni me había bañado.',
  'Yo nunca nunca he guardado un audio o captura solo porque me dio mucha ternura o risa.',
  'Yo nunca nunca he fingido que entendí un chiste solo para no preguntar dos veces.',
  'Yo nunca nunca he practicado una conversación frente al espejo antes de tenerla.',
  'Yo nunca nunca he cantado con sentimiento frente a alguien pensando que nadie miraba.',
  'Yo nunca nunca he comido escondido/a el último pedazo de algo rico.',
  'Yo nunca nunca he llorado de risa hasta que me doliera la panza contigo.',
  'Yo nunca nunca he enviado un mensaje al chat equivocado.',
  'Yo nunca nunca he hecho una playlist secreta pensando en alguien especial.',
  'Yo nunca nunca he buscado el significado de un sueño apenas desperté.',
  'Yo nunca nunca he cambiado de ropa 4 veces antes de una salida importante.',
  'Yo nunca nunca he pedido perdón primero aunque sabía que tenía un poquito de razón.',
];

export const FINISH_SENTENCE_PROMPTS: string[] = [
  'Lo que más me hace reír de ti es...',
  'Si ganáramos la lotería mañana, lo primero que haríamos juntos sería...',
  'Mi apodo secreto o favorito para ti sería...',
  'El día que más feliz me sentí contigo fue cuando...',
  'Si tuviéramos un restaurante o cafetería juntos, se llamaría...',
  'Algo que siempre quiero que recuerdes sobre ti es...',
  'Nuestro próximo viaje épico tiene que incluir...',
  'La canción que debería sonar cada vez que entramos a un lugar juntos es...',
  'En una emergencia zombie, tu trabajo en el equipo sería...',
  'Lo primero que noto cuando estás muy feliz es...',
];

export const MOST_LIKELY_PROMPTS: string[] = [
  '¿Quién tarda más en decidir qué película ver?',
  '¿Quién dice primero "te extraño" o escribe primero en la mañana?',
  '¿Quién se ríe en los momentos más serios?',
  '¿Quién organiza los mejores planes de último minuto?',
  '¿Quién se queda dormido primero viendo una serie?',
  '¿Quién recuerda hasta el más mínimo detalle de las fechas especiales?',
  '¿Quién canta más fuerte en el coche o en la ducha?',
  '¿Quién es más competitivo jugando Conecta 4 o Tic Tac Toe?',
  '¿Quién adopta primero a un perrito o gatito que vea en la calle?',
  '¿Quién se gasta el presupuesto en cafés, snacks o antojos?',
  '¿Quién manda más memes y TikToks al día?',
  '¿Quién hace amigos nuevos hasta en la fila del supermercado?',
  '¿Quién llora más rápido con una película emotiva?',
  '¿Quién sobrevive más tiempo en una isla desierta?',
  '¿Quién se pierde incluso usando Google Maps?',
  '¿Quién toma las mejores fotos del otro cuando está distraído?',
];

export const TOGETHER_ACTIVITIES: {
  title: string;
  detail: string;
  duration: string;
  badge: string;
}[] = [
  {
    title: 'Foto con objeto random',
    detail: 'Busquen el objeto más curioso de la habitación y tómense una selfie épica para Recuerdos.',
    duration: '3 min',
    badge: 'Creativo',
  },
  {
    title: 'Duelo de preguntas rápidas',
    detail: 'Siéntense frente a frente y respondan 3 preguntas de Cuppi al mismo tiempo a la cuenta de 3.',
    duration: '5 min',
    badge: 'Conexión',
  },
  {
    title: 'Playlist de 2 canciones',
    detail: 'Cada uno elige 1 canción que represente cómo se siente hoy y la escuchan juntos sin hablar.',
    duration: '7 min',
    badge: 'Emocional',
  },
  {
    title: 'Dibujo a ciegas',
    detail: 'En 60 segundos, dibujen el retrato del otro sin mirar el papel. ¡El ganador elige el snack!',
    duration: '4 min',
    badge: 'Divertido',
  },
  {
    title: '3 cosas que admiro de ti',
    detail: 'Tómense de las manos o mírense y díganse en voz alta 3 cualidades que admiran hoy.',
    duration: '3 min',
    badge: 'Cariño',
  },
  {
    title: 'Adivina la canción tarareada',
    detail: 'Cada uno tiene 3 turnos para tararear una canción sin letra. Quien adivine más gana un abrazo.',
    duration: '5 min',
    badge: 'Musical',
  },
  {
    title: 'Torre de objetos',
    detail: 'Tienen 60 segundos para construir la torre más alta posible con cosas seguras de la mesa.',
    duration: '2 min',
    badge: 'Competitivo',
  },
  {
    title: 'Masaje de hombros por turnos',
    detail: 'Pon un temporizador de 2 minutos para consentir al otro y luego cambian de turno.',
    duration: '4 min',
    badge: 'Bienestar',
  },
  {
    title: 'Mirada fija sin reír',
    detail: 'Mírense a los ojos 30 segundos sin hacer muecas. El primero en reír responde una Verdad.',
    duration: '2 min',
    badge: 'Divertido',
  },
  {
    title: 'Carta en 4 líneas',
    detail: 'Escriban cada uno una nota secreta de 4 líneas para el otro y léanla en voz alta.',
    duration: '5 min',
    badge: 'Romántico',
  },
  {
    title: 'Top 3 recuerdos favoritos',
    detail: 'Elijan sin ponerse de acuerdo sus 3 momentos favoritos juntos y comparen coincidencias.',
    duration: '6 min',
    badge: 'Nostalgia',
  },
  {
    title: 'Mini picnic improvisado',
    detail: 'Preparen fruta, galletas o café, pongan una manta en el suelo o sofá y desconéctense 15 minutos.',
    duration: '15 min',
    badge: 'Plan',
  },
];

export const STARTER_CHALLENGES: {
  title: string;
  description: string;
  category: ChallengeCategory;
  points: number;
}[] = [
  {
    title: 'Reto de la semana',
    description: 'Díganse 3 cosas que admiran del otro hoy, ya sea en persona o por mensaje.',
    category: 'pareja',
    points: 50,
  },
  {
    title: 'Reto exprés',
    description: 'Tomen una foto creativa con un objeto random que tengan cerca y guárdenla en Recuerdos.',
    category: 'divertido',
    points: 30,
  },
  {
    title: 'Reto emocional',
    description: 'Escriban una carta corta o nota especial sobre cómo se sienten y qué agradecen.',
    category: 'emocional',
    points: 45,
  },
  {
    title: 'Reto divertido',
    description: 'Hagan una imitación graciosa de su persona favorita o envíen un audio divertido.',
    category: 'divertido',
    points: 35,
  },
  {
    title: 'Check-in del día',
    description: 'Registra tu estado emocional de hoy en Control Emocional y manda un abrazo.',
    category: 'diarios',
    points: 25,
  },
  {
    title: 'Playlist compartida',
    description: 'Intercambien 2 canciones nuevas en el chat que les recuerden a un buen momento.',
    category: 'pareja',
    points: 35,
  },
  {
    title: 'Partida revancha',
    description: 'Jueguen juntos una partida completa de Conecta 4 o Tic Tac Toe online.',
    category: 'divertido',
    points: 40,
  },
];

export const CHALLENGE_POOL: {
  title: string;
  description: string;
  category: ChallengeCategory;
  points: number;
}[] = [
  {
    title: 'Mensaje sorpresa del mediodía',
    description: 'Envía un mensaje inesperado recordando un momento muy gracioso que vivieron.',
    category: 'diarios',
    points: 25,
  },
  {
    title: 'Cero quejas por 24 horas',
    description: 'Hoy celebran cada pequeña cosa buena del día y se la cuentan al final de la tarde.',
    category: 'emocional',
    points: 50,
  },
  {
    title: 'Duelo de Preguntas Profundas',
    description: 'Completen al menos 3 rondas seguidas de Preguntas de pareja/amigos sin saltarse ninguna.',
    category: 'pareja',
    points: 45,
  },
  {
    title: 'Selfie haciendo muecas',
    description: 'Guarden en Recuerdos su foto haciendo la cara más graciosa posible.',
    category: 'divertido',
    points: 30,
  },
  {
    title: 'Cita o llamada de 15 min sin distracciones',
    description: 'Dejen todo lo demás a un lado 15 minutos para hablar solo de sus sueños y planes.',
    category: 'pareja',
    points: 60,
  },
  {
    title: 'Pausa de respiración juntos',
    description: 'Hagan la pausa de calma de 1 minuto en Control Emocional y cuenten cómo bajó el estrés.',
    category: 'emocional',
    points: 35,
  },
  {
    title: 'Adivina el dibujo o emoji',
    description: 'Cuenta una película favorita solo con 5 emojis en el chat para que el otro adivine.',
    category: 'divertido',
    points: 25,
  },
  {
    title: 'Nota de gratitud',
    description: 'Escribe una nota en Recuerdos agradeciendo algo que el otro hizo por ti esta semana.',
    category: 'emocional',
    points: 40,
  },
  {
    title: 'Maratón de Memoria',
    description: 'Completa el juego de Memoria en nivel Experto (10 pares) y supera tu propio récord.',
    category: 'diarios',
    points: 45,
  },
  {
    title: 'Planear la próxima aventura',
    description: 'Jueguen ¿Qué prefieres? y elijan un plan real para hacer este fin de semana.',
    category: 'pareja',
    points: 50,
  },
  {
    title: 'Torneo de Futbolín Digital',
    description: 'Jueguen un partido de Futbolín Digital en Cuppi hasta llegar a 5 goles.',
    category: 'divertido',
    points: 55,
  },
  {
    title: 'Desactivar la Bomba en equipo',
    description: 'Superen juntos los 6 niveles de Bomba Cooperativa sin equivocarse.',
    category: 'pareja',
    points: 65,
  },
  {
    title: 'Batalla Naval estratégica',
    description: 'Hundan toda la flota enemiga en Batalla Naval online.',
    category: 'divertido',
    points: 45,
  },
  {
    title: 'Ocho Loco con revancha',
    description: 'Gana una partida de Ocho Loco (Cartas de Colores) gritando ¡CUPPI! al final.',
    category: 'divertido',
    points: 40,
  },
  {
    title: '3 agradecimientos nocturnos',
    description: 'Antes de dormir, escríbanse 3 cosas bonitas que agradecen del día de hoy.',
    category: 'emocional',
    points: 40,
  },
  {
    title: 'Simón Musical en equipo',
    description: 'Consigan una secuencia de al menos 7 colores juntos en Simón Cooperativo.',
    category: 'diarios',
    points: 50,
  },
];

export const HANGMAN_WORDS: { word: string; hint: string }[] = [
  { word: 'ATARDECER', hint: 'Momento dorado ideal para ver juntos' },
  { word: 'MARIPOSA', hint: 'Nervios bonitos en el estómago' },
  { word: 'CHOCOLATE', hint: 'Dulce favorito para levantar el ánimo' },
  { word: 'AVENTURA', hint: 'Plan espontáneo fuera de la rutina' },
  { word: 'CONFIDENCIA', hint: 'Secreto contado con total confianza' },
  { word: 'ESTRELLAS', hint: 'Brillan en el cielo nocturno' },
  { word: 'ABRAZO', hint: 'El mejor remedio en un día cansado' },
  { word: 'PLAYLIST', hint: 'Lista de canciones compartidas' },
  { word: 'CARCAJADA', hint: 'Risa fuerte e imparable' },
  { word: 'COMPLICIDAD', hint: 'Entenderse con solo una mirada' },
  { word: 'PRIMAVERA', hint: 'Estación llena de flores y color' },
  { word: 'TELEPATIA', hint: 'Pensar lo mismo al mismo tiempo' },
  { word: 'PALOMITAS', hint: 'Clásico de una noche de cine' },
  { word: 'SERENATA', hint: 'Música dedicada con cariño' },
  { word: 'HORIZONTE', hint: 'Donde el mar toca el cielo' },
  { word: 'ARCADE', hint: 'Salón de juegos competitivos' },
  { word: 'FUTBOLIN', hint: 'Juego de mesa con goles rápidos' },
  { word: 'PACIENCIA', hint: 'Clave para escucharse con calma' },
];

export const COOP_BOMB_PUZZLES: {
  stage: number;
  title: string;
  clue: string;
  options: string[];
  answer: string;
}[] = [
  {
    stage: 1,
    title: 'Cable de Energía',
    clue: 'Corten el cable cuya suma da exactamente 15.',
    options: ['6 + 8', '7 + 8', '9 + 5', '4 + 12'],
    answer: '7 + 8',
  },
  {
    stage: 2,
    title: 'Código de Colores',
    clue: '¿Qué color resulta de mezclar Azul + Amarillo?',
    options: ['Violeta', 'Verde', 'Naranja', 'Rosa'],
    answer: 'Verde',
  },
  {
    stage: 3,
    title: 'Secuencia Lógica',
    clue: 'Completa la serie: 2, 4, 8, 16, ___',
    options: ['24', '30', '32', '64'],
    answer: '32',
  },
  {
    stage: 4,
    title: 'Palabra Oculta',
    clue: 'Ordena las letras: O - M - R - A',
    options: ['ROMA', 'AMOR', 'RAMO', 'MORA'],
    answer: 'AMOR',
  },
  {
    stage: 5,
    title: 'Reflejo Rápido',
    clue: '¿Cuál de estos símbolos NO es un corazón?',
    options: ['💖', '💜', '🌟', '🧡'],
    answer: '🌟',
  },
  {
    stage: 6,
    title: 'Código Final',
    clue: 'Si 1 hora tiene 60 minutos, ¿cuántos minutos hay en 2 horas y media?',
    options: ['120', '140', '150', '180'],
    answer: '150',
  },
];

export const MEMORY_NOTE_TEMPLATES = [
  {
    title: 'Gracias por estar siempre',
    text: 'Gracias por estar en los días soleados y también en los nublados. Hacer equipo contigo lo hace todo más bonito.',
  },
  {
    title: '3 cosas que amo de nosotros',
    text: '1) Cómo nos reímos hasta de lo más tonto. 2) La paz que siento al hablar contigo. 3) Las ganas de seguir creando recuerdos.',
  },
  {
    title: 'Promesa de este mes',
    text: 'Prometemos darnos tiempo de calidad, escucharnos con paciencia y nunca dejar de jugar juntos.',
  },
];

export const QUICK_COMPLIMENTS = [
  'Solo pasaba a recordarte que eres una persona increíble y me alegra muchísimo tenerte en mi vida 💖',
  'Ojalá tu día esté siendo tan bonito como la sonrisa que me sacas cada vez que hablamos ✨',
  'Si hoy estás cansado/a, recuerda que no tienes que poder con todo a solas. Aquí estoy para ti 🫂',
  '¡Tengo ganas de jugar algo contigo! ¿Nos echamos un Conecta 4 o un ¿Qué prefieres? 🎮',
];

export const MEMORY_CARD_PAIRS = [
  { id: 'heart', icon: '💖', label: 'Cariño', color: 'from-rose-400 to-pink-500' },
  { id: 'star', icon: '🌟', label: 'Magia', color: 'from-amber-400 to-orange-500' },
  { id: 'music', icon: '🎵', label: 'Canción', color: 'from-violet-400 to-purple-500' },
  { id: 'coffee', icon: '☕', label: 'Cita', color: 'from-sky-400 to-blue-500' },
  { id: 'sun', icon: '🌅', label: 'Atardecer', color: 'from-pink-400 to-rose-500' },
  { id: 'flower', icon: '🌸', label: 'Calma', color: 'from-emerald-400 to-teal-500' },
  { id: 'game', icon: '🎮', label: 'Juego', color: 'from-indigo-400 to-violet-500' },
  { id: 'letter', icon: '💌', label: 'Carta', color: 'from-fuchsia-400 to-pink-500' },
  { id: 'pizza', icon: '🍕', label: 'Antojo', color: 'from-orange-400 to-red-500' },
  { id: 'moon', icon: '🌙', label: 'Noche', color: 'from-indigo-500 to-blue-600' },
];
