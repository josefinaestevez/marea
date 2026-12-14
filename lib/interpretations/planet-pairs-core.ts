import type { PairCore } from "./planet-pairs";

/**
 * The context-neutral core text for each planet pair (#200, #209): what meets what, in a flowing tone
 * (trine, sextile, an easy conjunction) and a tense one (square, opposition, a heavy conjunction).
 * No owner, no "you", no time, so a birth chart, a solar return and a synastry can all show it.
 */
export const PAIR_CORE: PairCore = {
  "Sun-Sun": {
    en: {
      flowing:
        "Purpose meets purpose with recognition: a similar way of shining and of going after what matters, which can make it easy to feel understood.",
      tense:
        "Purpose meets a mirror of itself: two wills that want the spotlight or the final say can compete, and that rivalry can also sharpen what each one stands for.",
    },
    es: {
      flowing:
        "Dos maneras de brillar se reconocen: un estilo parecido de buscar lo que importa, que puede dar una sensación de entendimiento natural.",
      tense:
        "El propósito se encuentra con su reflejo: dos voluntades que quieren protagonismo o la última palabra pueden competir, y esa rivalidad también ayuda a definir lo que defiende cada una.",
    },
  },
  "Sun-Moon": {
    en: {
      flowing:
        "Purpose and feeling pull in the same direction: what is wanted and what is needed tend to agree, which can bring a quiet sense of being at home.",
      tense:
        "Purpose and feeling ask for different things: the drive to go forward can rub against the need for comfort, and listening to both can make each wiser.",
    },
    es: {
      flowing:
        "El propósito y las emociones van en la misma dirección: lo que se quiere y lo que se necesita suelen coincidir, y eso puede traer una tranquila sensación de hogar.",
      tense:
        "El propósito y las emociones piden cosas distintas: las ganas de avanzar pueden chocar con la necesidad de calma, y escuchar a ambos puede hacer más sabio a cada uno.",
    },
  },
  "Sun-Mercury": {
    en: {
      flowing:
        "Identity and thought work together: ideas tend to come out in a voice that feels genuine, and talking things through can clarify what matters.",
      tense:
        "Identity and thought can get tangled: opinions may feel like part of the self, so a disagreement can sting more than expected. Some distance helps ideas breathe.",
    },
    es: {
      flowing:
        "La identidad y el pensamiento colaboran: las ideas suelen expresarse con una voz auténtica, y hablar las cosas puede aclarar lo que importa.",
      tense:
        "La identidad y el pensamiento pueden enredarse: las opiniones se viven como parte de lo que se es y un desacuerdo puede doler más de la cuenta. Algo de distancia deja respirar a las ideas.",
    },
  },
  "Sun-Venus": {
    en: {
      flowing:
        "Purpose and affection light each other up: warmth comes easily, and there can be real pleasure in sharing what is enjoyed and valued.",
      tense:
        "Purpose and affection can pull apart: the wish to shine and the wish to please may compete, inviting a closer look at what is truly valued.",
    },
    es: {
      flowing:
        "El propósito y el afecto se iluminan mutuamente: la calidez surge con facilidad y puede haber verdadero placer en compartir lo que se disfruta y se valora.",
      tense:
        "El propósito y el afecto pueden tirar hacia lados distintos: las ganas de brillar y las de agradar compiten, y eso invita a mirar qué se valora de verdad.",
    },
  },
  "Sun-Mars": {
    en: {
      flowing:
        "Purpose and drive move together: there can be energy to start things, courage to act on what matters and a lively, healthy confidence.",
      tense:
        "Purpose and drive can push too hard: impatience, competition or quick sparks of anger may flare, and the same heat can fuel brave, decisive action.",
    },
    es: {
      flowing:
        "El propósito y el impulso avanzan juntos: puede haber energía para empezar cosas, valentía para actuar por lo que importa y una confianza viva y sana.",
      tense:
        "El propósito y el impulso pueden empujar de más: la impaciencia, la competencia o el enfado rápido pueden saltar, y ese mismo fuego puede alimentar decisiones valientes.",
    },
  },
  "Sun-Jupiter": {
    en: {
      flowing:
        "Purpose meets generosity: confidence and optimism can grow, with a sense of room to expand and a readiness to see the good in things.",
      tense:
        "Purpose meets excess: enthusiasm can promise more than it can hold, or pride can grow a little too large. Keeping big hopes on solid ground helps.",
    },
    es: {
      flowing:
        "El propósito se encuentra con la generosidad: pueden crecer la confianza y el optimismo, con sensación de espacio para expandirse y facilidad para ver lo bueno.",
      tense:
        "El propósito se encuentra con el exceso: el entusiasmo puede prometer más de lo que sostiene, o el orgullo crecer un poco de más. Ayuda dar a las grandes esperanzas un suelo firme.",
    },
  },
  "Sun-Saturn": {
    en: {
      flowing:
        "Purpose and structure steady each other: ambitions get patience and a practical shape, and effort can build something that lasts.",
      tense:
        "Purpose meets limits: self-doubt, heavy duty or a sense of being held back can weigh on things, and working through it slowly can build real, earned confidence.",
    },
    es: {
      flowing:
        "El propósito y la estructura se dan estabilidad: las ambiciones ganan paciencia y forma práctica, y el esfuerzo puede construir algo duradero.",
      tense:
        "El propósito se encuentra con los límites: las dudas, el peso del deber o la sensación de freno pueden hacerse notar, y trabajarlos con calma puede dar una confianza bien ganada.",
    },
  },
  "Sun-Uranus": {
    en: {
      flowing:
        "Change and freedom touch identity in an easy way: there can be room to be original, try new paths and let the sense of self keep evolving.",
      tense:
        "Change and freedom touch identity with a jolt: restlessness or sudden turns can unsettle plans, and they can also free a truer, less conventional self.",
    },
    es: {
      flowing:
        "El cambio y la libertad rozan la identidad con soltura: puede haber espacio para ser original, probar caminos nuevos y dejar que la propia forma de ser siga evolucionando.",
      tense:
        "El cambio y la libertad sacuden la identidad: la inquietud o los giros repentinos pueden desordenar planes, y también liberar una forma de ser más auténtica y menos convencional.",
    },
  },
  "Sun-Neptune": {
    en: {
      flowing:
        "Ideals and empathy soften identity: imagination, compassion and a sense of something larger can flow into what feels meaningful.",
      tense:
        "Ideals blur identity: it may be hard to see clearly what is real or wanted, or easy to give too much. Gentle reality checks help the dream stay kind.",
    },
    es: {
      flowing:
        "Los ideales y la empatía suavizan la identidad: la imaginación, la compasión y la sensación de algo más grande pueden dar sentido a lo que se hace.",
      tense:
        "Los ideales difuminan la identidad: puede costar ver con claridad qué es real o qué se quiere, o resultar fácil darse de más. Contrastar con la realidad ayuda a que el sueño siga siendo amable.",
    },
  },
  "Sun-Pluto": {
    en: {
      flowing:
        "Depth touches identity in a steady way: there can be resilience, focus and the strength to change from within when something no longer fits.",
      tense:
        "Depth and intensity press on identity: power struggles or all-or-nothing feelings may surface, and facing them honestly can lead to a deep renewal.",
    },
    es: {
      flowing:
        "La profundidad toca la identidad con firmeza: puede haber resiliencia, concentración y fuerza para cambiar desde dentro cuando algo deja de encajar.",
      tense:
        "La profundidad y la intensidad presionan sobre la identidad: pueden aparecer luchas de poder o emociones de todo o nada, y afrontarlas con honestidad puede traer una renovación profunda.",
    },
  },
  "Moon-Moon": {
    en: {
      flowing:
        "Feeling meets feeling with recognition: similar needs and rhythms of comfort can make it easy to feel at ease and understood without many words.",
      tense:
        "Feeling meets its mirror: needs may clash, or moods may echo and amplify each other. Naming what each mood is asking for can turn friction into care.",
    },
    es: {
      flowing:
        "Las emociones se reconocen entre sí: necesidades y ritmos parecidos pueden hacer fácil sentirse a gusto y con comprensión sin muchas palabras.",
      tense:
        "Las emociones se encuentran con su reflejo: las necesidades pueden chocar o los estados de ánimo amplificarse. Poner nombre a lo que pide cada uno puede convertir la fricción en cuidado.",
    },
  },
  "Moon-Mercury": {
    en: {
      flowing:
        "Feeling and thought speak the same language: emotions can find words easily, and conversation can be a real source of comfort.",
      tense:
        "Feeling and thought can talk past each other: the head may argue with the heart, or worry may run in circles. Slowing down helps both be heard.",
    },
    es: {
      flowing:
        "Las emociones y el pensamiento hablan el mismo idioma: lo que se siente encuentra palabras con facilidad y conversar puede ser un verdadero consuelo.",
      tense:
        "Las emociones y el pensamiento pueden no entenderse: la cabeza discute con el corazón o la preocupación da vueltas. Ir más despacio ayuda a escuchar a ambos.",
    },
  },
  "Moon-Venus": {
    en: {
      flowing:
        "Feeling and affection blend gently: there can be tenderness, a taste for simple pleasures and a natural knack for making a place feel welcoming.",
      tense:
        "Feeling and affection want slightly different things: the need for comfort and the wish for pleasure or approval may tug, inviting more honesty about what truly nourishes.",
    },
    es: {
      flowing:
        "Las emociones y el afecto se mezclan con suavidad: puede haber ternura, gusto por los placeres sencillos y una facilidad natural para crear un ambiente acogedor.",
      tense:
        "Las emociones y el afecto quieren cosas algo distintas: la necesidad de consuelo y las ganas de placer o aprobación pueden tirar, e invitan a mirar con sinceridad qué nutre de verdad.",
    },
  },
  "Moon-Mars": {
    en: {
      flowing:
        "Feeling and drive support each other: emotions can turn into action, with the courage to protect what matters and ask for what is needed.",
      tense:
        "Feeling and drive collide: moods can flare quickly into irritation or defensiveness. The same heat, handled with care, can be honest and protective.",
    },
    es: {
      flowing:
        "Las emociones y el impulso se apoyan: lo que se siente puede convertirse en acción, con valentía para proteger lo que importa y pedir lo que se necesita.",
      tense:
        "Las emociones y el impulso chocan: el ánimo puede pasar rápido a la irritación o a ponerse a la defensiva. Ese mismo calor, bien cuidado, puede ser sincero y protector.",
    },
  },
  "Moon-Jupiter": {
    en: {
      flowing:
        "Feeling meets generosity: warmth, good cheer and emotional openness can grow, along with a trust that there is enough care to go round.",
      tense:
        "Feeling meets excess: emotions can swell, comfort can turn into indulgence, or hopes can outrun what is needed. Some measure keeps the generosity real.",
    },
    es: {
      flowing:
        "Las emociones se encuentran con la generosidad: pueden crecer la calidez, el buen humor y la apertura, con la confianza de que hay cuidado de sobra.",
      tense:
        "Las emociones se encuentran con el exceso: lo que se siente puede desbordarse, el consuelo volverse capricho o las esperanzas ir por delante. Algo de medida mantiene viva la generosidad.",
    },
  },
  "Moon-Saturn": {
    en: {
      flowing:
        "Feeling and structure steady each other: emotions find a reliable shape, and care can show up as loyalty, patience and quiet dependability.",
      tense:
        "Feeling meets restraint: needs may feel heavy or hard to show, or comfort may seem scarce. Patience with that reserve can grow a sturdy, mature kind of care.",
    },
    es: {
      flowing:
        "Las emociones y la estructura se dan estabilidad: lo que se siente encuentra una forma fiable, y el cuidado se expresa como lealtad, paciencia y constancia tranquila.",
      tense:
        "Las emociones se encuentran con la contención: las necesidades pueden pesar o costar mostrarse, y el consuelo parecer escaso. La paciencia con esa reserva puede dar un cuidado sólido y maduro.",
    },
  },
  "Moon-Uranus": {
    en: {
      flowing:
        "Change and freedom touch feelings lightly: there can be emotional openness to the new, and a comfort that leaves plenty of room to breathe.",
      tense:
        "Change and freedom unsettle feelings: moods may shift suddenly, or closeness and independence may pull against each other. Room for both can bring a freer calm.",
    },
    es: {
      flowing:
        "El cambio y la libertad rozan las emociones con ligereza: puede haber apertura a lo nuevo y un bienestar que deja mucho espacio para respirar.",
      tense:
        "El cambio y la libertad agitan las emociones: el ánimo puede cambiar de golpe, o la cercanía y la independencia tirar en sentidos opuestos. Dar espacio a ambas puede traer una calma más libre.",
    },
  },
  "Moon-Neptune": {
    en: {
      flowing:
        "Ideals and empathy flow into feeling: sensitivity, intuition and compassion can deepen, along with a gift for sensing what is left unspoken.",
      tense:
        "Ideals blur feeling: moods may be hard to read, and others’ emotions easy to absorb. Clear boundaries help sensitivity stay a gift.",
    },
    es: {
      flowing:
        "Los ideales y la empatía impregnan las emociones: la sensibilidad, la intuición y la compasión pueden ahondarse, con un don para percibir lo que no se dice.",
      tense:
        "Los ideales difuminan las emociones: el ánimo puede ser difícil de leer y resultar fácil absorber lo que sienten los demás. Unos límites claros ayudan a que la sensibilidad siga siendo un don.",
    },
  },
  "Moon-Pluto": {
    en: {
      flowing:
        "Depth touches feeling: emotions run strong and loyal, and there can be a capacity to stay with hard feelings until they transform.",
      tense:
        "Depth and intensity grip feeling: fear of loss, jealousy or a need for control may stir. Meeting those feelings honestly can heal something old.",
    },
    es: {
      flowing:
        "La profundidad toca las emociones: lo que se siente es intenso y leal, y puede haber capacidad para sostener lo difícil hasta que se transforme.",
      tense:
        "La profundidad y la intensidad atrapan las emociones: pueden removerse el miedo a perder, los celos o la necesidad de control. Mirarlos con honestidad puede sanar algo antiguo.",
    },
  },
  "Mercury-Mercury": {
    en: {
      flowing:
        "Thought meets thought with ease: similar ways of reasoning and talking can make conversation quick, playful and easy to follow.",
      tense:
        "Thought meets its mirror: different logic or a shared stubbornness can lead to debate and misunderstanding, which can also sharpen how ideas are put.",
    },
    es: {
      flowing:
        "El pensamiento se encuentra con su igual: formas parecidas de razonar y de hablar pueden hacer la conversación ágil, divertida y fácil de seguir.",
      tense:
        "El pensamiento se encuentra con su reflejo: lógicas distintas o una terquedad compartida pueden llevar al debate y al malentendido, y también afinar la forma de expresar las ideas.",
    },
  },
  "Mercury-Venus": {
    en: {
      flowing:
        "Thought and affection meet kindly: words can be warm and gracious, with a gift for diplomacy, beauty and pleasant conversation.",
      tense:
        "Thought and affection can get crossed: the wish to be liked may soften what needs saying, or words may land harder than meant. Honest kindness helps.",
    },
    es: {
      flowing:
        "El pensamiento y el afecto se encuentran con amabilidad: las palabras pueden ser cálidas y elegantes, con un don para la diplomacia, la belleza y la buena conversación.",
      tense:
        "El pensamiento y el afecto pueden cruzarse: las ganas de agradar suavizan lo que hay que decir, o las palabras llegan más duras de lo previsto. Ayuda una amabilidad sincera.",
    },
  },
  "Mercury-Mars": {
    en: {
      flowing:
        "Thought and drive sharpen each other: ideas turn quickly into action, and there can be a talent for direct, energetic, decisive speech.",
      tense:
        "Thought and drive can clash: words may come out sharp, debates heat up, or impatience cut thinking short. The same edge can make ideas brave and clear.",
    },
    es: {
      flowing:
        "El pensamiento y el impulso se afilan mutuamente: las ideas pasan rápido a la acción y puede haber talento para hablar de forma directa, enérgica y decidida.",
      tense:
        "El pensamiento y el impulso pueden chocar: las palabras salen afiladas, los debates se calientan o la impaciencia corta la reflexión. Ese mismo filo puede dar ideas valientes y claras.",
    },
  },
  "Mercury-Jupiter": {
    en: {
      flowing:
        "Thought meets generosity: curiosity widens, learning can feel joyful, and there may be a gift for seeing the big picture and sharing it.",
      tense:
        "Thought meets excess: big ideas may skip the details, or promises run ahead of the facts. Checking the small print keeps the vision trustworthy.",
    },
    es: {
      flowing:
        "El pensamiento se encuentra con la generosidad: la curiosidad se amplía, aprender puede ser una alegría y puede haber un don para ver el conjunto y compartirlo.",
      tense:
        "El pensamiento se encuentra con el exceso: las grandes ideas pueden saltarse los detalles o las promesas adelantarse a los hechos. Revisar la letra pequeña mantiene la visión fiable.",
    },
  },
  "Mercury-Saturn": {
    en: {
      flowing:
        "Thought and structure work together: ideas become careful and well grounded, with patience for study, planning and precise words.",
      tense:
        "Thought meets limits: doubt, criticism or fear of saying the wrong thing may slow ideas down. Patient practice can turn that care into real authority.",
    },
    es: {
      flowing:
        "El pensamiento y la estructura colaboran: las ideas se vuelven cuidadosas y bien fundadas, con paciencia para estudiar, planificar y elegir las palabras justas.",
      tense:
        "El pensamiento se encuentra con los límites: la duda, la crítica o el miedo a equivocarse pueden frenar las ideas. La práctica paciente puede convertir ese cuidado en autoridad real.",
    },
  },
  "Mercury-Uranus": {
    en: {
      flowing:
        "Change and freedom spark thought: insights can arrive suddenly, with a talent for original ideas and fresh ways of seeing.",
      tense:
        "Change and freedom jolt thought: the mind may race, jump between ideas or speak too abruptly. Grounding flashes of insight helps them land.",
    },
    es: {
      flowing:
        "El cambio y la libertad encienden el pensamiento: las intuiciones pueden llegar de golpe y puede haber talento para ideas originales y miradas nuevas.",
      tense:
        "El cambio y la libertad sacuden el pensamiento: la mente puede acelerarse, saltar de una idea a otra o hablar de forma brusca. Dar tierra a los destellos ayuda a que cuajen.",
    },
  },
  "Mercury-Neptune": {
    en: {
      flowing:
        "Ideals and imagination flow into thought: words can carry poetry, intuition and compassion, with a gift for images and stories.",
      tense:
        "Ideals blur thought: facts can get fuzzy, messages misread, or wishful thinking fill the gaps. Checking the details keeps imagination an ally.",
    },
    es: {
      flowing:
        "Los ideales y la imaginación tiñen el pensamiento: las palabras pueden llevar poesía, intuición y compasión, con un don para las imágenes y los relatos.",
      tense:
        "Los ideales difuminan el pensamiento: los hechos pueden volverse borrosos, los mensajes malinterpretarse o los deseos rellenar los huecos. Revisar los detalles hace de la imaginación una aliada.",
    },
  },
  "Mercury-Pluto": {
    en: {
      flowing:
        "Depth touches thought: the mind can dig beneath the surface, with focus, insight and a talent for getting to the heart of things.",
      tense:
        "Depth and intensity press on thought: obsessive thinking, suspicion or words used to control may surface. The same probing mind can uncover honest truths.",
    },
    es: {
      flowing:
        "La profundidad toca el pensamiento: la mente puede ir más allá de la superficie, con concentración, perspicacia y talento para llegar al fondo de las cosas.",
      tense:
        "La profundidad y la intensidad presionan el pensamiento: pueden aparecer ideas obsesivas, sospechas o palabras usadas para controlar. Esa misma mente indagadora puede sacar a la luz verdades sinceras.",
    },
  },
  "Venus-Venus": {
    en: {
      flowing:
        "Affection meets affection with recognition: similar tastes and ways of showing warmth can make shared pleasures feel easy and natural.",
      tense:
        "Affection meets its mirror: different tastes or the same wish to be appreciated may compete. Noticing what each one values can turn comparison into appreciation.",
    },
    es: {
      flowing:
        "El afecto se reconoce en el afecto: gustos parecidos y formas similares de mostrar cariño pueden hacer que los placeres compartidos fluyan con naturalidad.",
      tense:
        "El afecto se encuentra con su reflejo: gustos distintos o las mismas ganas de reconocimiento pueden competir. Fijarse en lo que valora cada uno puede convertir la comparación en aprecio.",
    },
  },
  "Venus-Mars": {
    en: {
      flowing:
        "Affection and desire move in step: warmth and passion support each other, and there can be a lively, creative energy in what is enjoyed.",
      tense:
        "Affection and desire pull in different directions: tenderness and wanting can spark friction as well as attraction. Balancing gentleness with boldness can bring both alive.",
    },
    es: {
      flowing:
        "El afecto y el deseo van al mismo paso: la calidez y la pasión se sostienen, y puede haber una energía viva y creativa en lo que se disfruta.",
      tense:
        "El afecto y el deseo tiran hacia lados distintos: la ternura y las ganas pueden generar tanto fricción como atracción. Equilibrar delicadeza y atrevimiento puede dar vida a ambos.",
    },
  },
  "Venus-Jupiter": {
    en: {
      flowing:
        "Affection meets generosity: warmth, kindness and enjoyment can expand, with an easy openness to beauty and good company.",
      tense:
        "Affection meets excess: generosity may turn into overdoing it, or pleasure into too much of a good thing. A little restraint keeps the enjoyment sweet.",
    },
    es: {
      flowing:
        "El afecto se encuentra con la generosidad: la calidez, la amabilidad y el disfrute pueden ampliarse, con una apertura natural a la belleza y a la buena compañía.",
      tense:
        "El afecto se encuentra con el exceso: la generosidad puede volverse desmesura y los placeres pasarse de la raya. Un poco de contención mantiene el gusto por disfrutar.",
    },
  },
  "Venus-Saturn": {
    en: {
      flowing:
        "Affection and commitment steady each other: warmth gets a lasting shape, loyalty gets tenderness, and what is valued can be built slowly and well.",
      tense:
        "Affection meets restraint: warmth may feel guarded, or pleasure held back by duty or fear of rejection. Patience can turn caution into affection that is chosen and kept.",
    },
    es: {
      flowing:
        "El afecto y el compromiso se sostienen: la calidez adquiere una forma duradera, la lealtad gana ternura y lo que se valora puede construirse despacio y bien.",
      tense:
        "El afecto se encuentra con la contención: la calidez puede mostrarse reservada o el placer verse frenado por el deber o el miedo al rechazo. La paciencia puede convertir la cautela en un afecto elegido y cuidado.",
    },
  },
  "Venus-Uranus": {
    en: {
      flowing:
        "Change and freedom refresh affection: there can be delight in the unusual, warmth that respects independence and a taste for surprise.",
      tense:
        "Change and freedom stir affection: closeness and the need for space may pull against each other, and attractions can be sudden. Room for freedom can keep warmth alive.",
    },
    es: {
      flowing:
        "El cambio y la libertad renuevan el afecto: puede haber gusto por lo insólito, una calidez que respeta la independencia y placer en las sorpresas.",
      tense:
        "El cambio y la libertad agitan el afecto: la cercanía y la necesidad de espacio pueden tirar en sentidos opuestos, y las atracciones llegar de repente. Dejar espacio a la libertad mantiene viva la calidez.",
    },
  },
  "Venus-Neptune": {
    en: {
      flowing:
        "Ideals and empathy soften affection: there can be tenderness, compassion and a fine sense for art, music and a beauty that feels almost dreamlike.",
      tense:
        "Ideals blur affection: it may be easy to see what is hoped for rather than what is there, or to give too much. Kind clarity helps keep the dream honest.",
    },
    es: {
      flowing:
        "Los ideales y la empatía suavizan el afecto: puede haber ternura, compasión y una sensibilidad fina para el arte, la música y una belleza casi de ensueño.",
      tense:
        "Los ideales difuminan el afecto: puede ser fácil ver lo que se espera en lugar de lo que hay, o darse de más. Una claridad amable ayuda a que el sueño siga siendo honesto.",
    },
  },
  "Venus-Pluto": {
    en: {
      flowing:
        "Depth touches affection: attachments can be strong, loyal and transforming, with a capacity for closeness that does not stay on the surface.",
      tense:
        "Depth and intensity grip affection: jealousy, possessiveness or all-or-nothing attachment may stir. Facing them honestly can turn intensity into deeper trust.",
    },
    es: {
      flowing:
        "La profundidad toca el afecto: los vínculos pueden ser fuertes, leales y transformadores, con una capacidad de cercanía que no se queda en la superficie.",
      tense:
        "La profundidad y la intensidad atrapan el afecto: pueden removerse los celos, la posesividad o un apego de todo o nada. Afrontarlos con honestidad puede convertir la intensidad en una confianza más honda.",
    },
  },
  "Mars-Mars": {
    en: {
      flowing:
        "Drive meets drive with recognition: similar energy and pace can make it easy to act in tandem, compete playfully or share an effort.",
      tense:
        "Drive meets its mirror: two forces that both want to lead can clash, and tempers may rise. Pointed at a common goal, the same energy gets a lot done.",
    },
    es: {
      flowing:
        "El impulso se reconoce en el impulso: una energía y un ritmo parecidos pueden facilitar la acción conjunta, la competencia en broma o el esfuerzo compartido.",
      tense:
        "El impulso se encuentra con su reflejo: dos fuerzas que quieren llevar la iniciativa pueden chocar y los ánimos calentarse. Dirigida a una meta común, esa energía logra mucho.",
    },
  },
  "Mars-Jupiter": {
    en: {
      flowing:
        "Drive meets generosity: energy finds a hopeful aim, with enthusiasm, confidence and the stamina to go after something big.",
      tense:
        "Drive meets excess: overconfidence or doing too much at once can lead to burnout or rash moves. Pacing the enthusiasm lets it go further.",
    },
    es: {
      flowing:
        "El impulso se encuentra con la generosidad: la energía encuentra un objetivo esperanzador, con entusiasmo, confianza y aguante para ir a por algo grande.",
      tense:
        "El impulso se encuentra con el exceso: la confianza desmedida o hacer demasiado a la vez pueden agotar o llevar a decisiones precipitadas. Dosificar el entusiasmo lo hace llegar más lejos.",
    },
  },
  "Mars-Saturn": {
    en: {
      flowing:
        "Drive and structure work together: energy becomes disciplined and steady, with the patience to keep going until a hard task is done.",
      tense:
        "Drive meets limits: frustration, blocked effort or a stop-start rhythm can build up. Working with the resistance rather than against it can forge real endurance.",
    },
    es: {
      flowing:
        "El impulso y la estructura colaboran: la energía se vuelve disciplinada y constante, con la paciencia para seguir hasta terminar una tarea difícil.",
      tense:
        "El impulso se encuentra con los límites: pueden acumularse la frustración, el esfuerzo bloqueado o un ritmo de arranque y freno. Trabajar con la resistencia, y no contra ella, puede forjar verdadero aguante.",
    },
  },
  "Mars-Uranus": {
    en: {
      flowing:
        "Change and freedom electrify drive: there can be quick reflexes, inventive action and the courage to break from routine.",
      tense:
        "Change and freedom jolt drive: impulsive moves, rebellion or restless energy may surface suddenly. A safe outlet can make that energy a force for brave change.",
    },
    es: {
      flowing:
        "El cambio y la libertad electrizan el impulso: puede haber reflejos rápidos, acción inventiva y valentía para salir de la rutina.",
      tense:
        "El cambio y la libertad sacuden el impulso: pueden surgir de repente movimientos impulsivos, rebeldía o una energía inquieta. Darle una salida segura puede convertirla en motor de cambios valientes.",
    },
  },
  "Mars-Neptune": {
    en: {
      flowing:
        "Ideals and empathy guide drive: energy can go into causes, art or caring work, acting on behalf of something larger.",
      tense:
        "Ideals blur drive: energy may drift, motives get confused, or action wait for a perfect moment. Small, concrete steps help bring the ideal within reach.",
    },
    es: {
      flowing:
        "Los ideales y la empatía orientan el impulso: la energía puede ir hacia causas, el arte o el cuidado, actuando en nombre de algo más grande.",
      tense:
        "Los ideales difuminan el impulso: la energía puede dispersarse, los motivos confundirse o la acción esperar un momento perfecto. Pasos pequeños y concretos acercan el ideal.",
    },
  },
  "Mars-Pluto": {
    en: {
      flowing:
        "Depth fuels drive: there can be great stamina, focus and the will to see something through, even through hard change.",
      tense:
        "Depth and intensity charge drive: power struggles, anger or a need to win at all costs may surface. Used with awareness, that force can transform what is stuck.",
    },
    es: {
      flowing:
        "La profundidad alimenta el impulso: puede haber gran resistencia, concentración y voluntad para llevar algo hasta el final, incluso a través de cambios difíciles.",
      tense:
        "La profundidad y la intensidad cargan el impulso: pueden aparecer luchas de poder, ira o la necesidad de ganar a toda costa. Usada con conciencia, esa fuerza puede transformar lo que está estancado.",
    },
  },
  "Jupiter-Jupiter": {
    en: {
      flowing:
        "Growth meets growth with recognition: similar hopes, values and ways of finding meaning can make optimism easy to share.",
      tense:
        "Growth meets its mirror: different beliefs or the same appetite for more can compete. Respecting other views can widen the horizon further.",
    },
    es: {
      flowing:
        "El crecimiento se reconoce en el crecimiento: esperanzas, valores y formas parecidas de buscar sentido pueden hacer fácil compartir el optimismo.",
      tense:
        "El crecimiento se encuentra con su reflejo: creencias distintas o el mismo apetito de más pueden competir. Respetar otras miradas puede ampliar aún más el horizonte.",
    },
  },
  "Jupiter-Saturn": {
    en: {
      flowing:
        "Growth and structure balance each other: hope gets a practical plan and patience gets a reason to believe, so progress can be steady.",
      tense:
        "Growth and structure pull against each other: the urge to expand meets caution and limits. Finding a pace between them can lead to growth that holds.",
    },
    es: {
      flowing:
        "El crecimiento y la estructura se equilibran: la esperanza recibe un plan práctico y la paciencia un motivo para confiar, de modo que el avance puede ser constante.",
      tense:
        "El crecimiento y la estructura tiran en sentidos opuestos: las ganas de expandirse chocan con la prudencia y los límites. Encontrar el ritmo entre ambos puede llevar a un crecimiento que se sostiene.",
    },
  },
  "Jupiter-Uranus": {
    en: {
      flowing:
        "Change and freedom open up growth: there can be unexpected openings, fresh ideas and an appetite for exploring unknown territory.",
      tense:
        "Change and freedom unsettle growth: restlessness may push for sudden leaps or too many directions at once. Choosing which new path to follow keeps the excitement fruitful.",
    },
    es: {
      flowing:
        "El cambio y la libertad abren el crecimiento: puede haber oportunidades inesperadas, ideas frescas y ganas de explorar territorios desconocidos.",
      tense:
        "El cambio y la libertad agitan el crecimiento: la inquietud puede empujar a saltos repentinos o a demasiadas direcciones a la vez. Elegir qué camino nuevo seguir hace fructífero el entusiasmo.",
    },
  },
  "Jupiter-Neptune": {
    en: {
      flowing:
        "Ideals and empathy widen growth: generosity, faith and imagination can flow together into compassion and a sense of meaning.",
      tense:
        "Ideals blur growth: hopes may stretch beyond what is real, or generosity lose its limits. Keeping one foot on the ground lets the vision stay inspiring.",
    },
    es: {
      flowing:
        "Los ideales y la empatía amplían el crecimiento: la generosidad, la fe y la imaginación pueden unirse en compasión y sentido.",
      tense:
        "Los ideales difuminan el crecimiento: las esperanzas pueden ir más allá de lo real o la generosidad perder sus límites. Mantener un pie en el suelo permite que la visión siga inspirando.",
    },
  },
  "Jupiter-Pluto": {
    en: {
      flowing:
        "Depth touches growth: there can be ambition with substance, the power to regenerate and a belief in deep, lasting change.",
      tense:
        "Depth and intensity magnify growth: ambition may turn into a hunger for more control or influence. Used with care, that power can be truly transforming.",
    },
    es: {
      flowing:
        "La profundidad toca el crecimiento: puede haber ambición con fondo, capacidad de regenerarse y confianza en cambios profundos y duraderos.",
      tense:
        "La profundidad y la intensidad agrandan el crecimiento: la ambición puede convertirse en ansia de más control o influencia. Usado con cuidado, ese poder puede ser transformador de verdad.",
    },
  },
  "Saturn-Saturn": {
    en: {
      flowing:
        "Structure meets structure with recognition: similar ways of handling duty, time and effort can make commitments feel steady and well understood.",
      tense:
        "Structure meets its mirror: different rules or the same fear of failing may harden into rigidity. Easing control a little can turn the weight into maturity.",
    },
    es: {
      flowing:
        "La estructura se reconoce en la estructura: formas parecidas de llevar el deber, el tiempo y el esfuerzo pueden hacer que los compromisos se sientan firmes y comprendidos.",
      tense:
        "La estructura se encuentra con su reflejo: normas distintas o el mismo miedo a fallar pueden endurecerse en rigidez. Soltar un poco el control puede convertir ese peso en madurez.",
    },
  },
  "Saturn-Uranus": {
    en: {
      flowing:
        "Change and freedom meet structure constructively: old forms can be updated without being torn down, so innovation gets a sound base.",
      tense:
        "Change and freedom clash with structure: the old and the new, safety and freedom, may pull hard against each other. Respecting both can lead to reform rather than rupture.",
    },
    es: {
      flowing:
        "El cambio y la libertad se encuentran con la estructura de forma constructiva: lo antiguo puede renovarse sin derribarse, y la innovación gana una base sólida.",
      tense:
        "El cambio y la libertad chocan con la estructura: lo viejo y lo nuevo, la seguridad y la libertad, pueden tirar con fuerza. Respetar ambos puede llevar a una reforma en lugar de a una ruptura.",
    },
  },
  "Saturn-Neptune": {
    en: {
      flowing:
        "Ideals and empathy meet structure: dreams can be given a practical form, and responsibility can be softened by compassion and purpose.",
      tense:
        "Ideals blur structure: plans may dissolve, or reality may disappoint the dream. Patiently shaping ideals into something workable can make them real.",
    },
    es: {
      flowing:
        "Los ideales y la empatía se encuentran con la estructura: los sueños pueden tomar forma práctica y la responsabilidad suavizarse con compasión y sentido.",
      tense:
        "Los ideales difuminan la estructura: los planes pueden deshacerse o la realidad decepcionar al sueño. Dar forma con paciencia a los ideales puede hacerlos realidad.",
    },
  },
  "Saturn-Pluto": {
    en: {
      flowing:
        "Depth touches structure: there can be great endurance, discipline and the strength to rebuild something solid from the ground up.",
      tense:
        "Depth and intensity press on structure: pressure, control or hard endings may test what has been built. What comes through that test tends to be strong.",
    },
    es: {
      flowing:
        "La profundidad toca la estructura: puede haber gran resistencia, disciplina y fuerza para reconstruir algo sólido desde los cimientos.",
      tense:
        "La profundidad y la intensidad presionan la estructura: la presión, el control o los finales difíciles pueden poner a prueba lo construido. Lo que supera esa prueba suele salir reforzado.",
    },
  },
};
