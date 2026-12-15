export const journalCopy = {
  en: {
    title: "My journal",
    readingTitle: "Saved reading",
    intro: "Revisit the transit readings, solar returns and synastries you’ve chosen to save.",
    empty: "You haven’t saved any readings yet.",
    noMore: "No more readings here.",
    savedToday: "You saved this reading today.",
    syncFailed: "Couldn’t update the saved reading with what’s on screen now.",
    unavailable: "The journal is unavailable right now.",
    loading: "Loading your journal…",
    save: "Save reading",
    saved: "Reading saved.",
    saveHelp:
      "Saves these transits to your journal, with today’s date. It includes the planet positions at birth, which can reveal the birth date, so delete the reading too if you no longer want it kept.",
    saveSignIn: "Sign in or create an account to save this reading to your journal.",
    transits: {
      label: "Transits",
      // `label` is the day of transits as the journal names it (kind, date and person).
      deleteRow: (label: string) => `Delete ${label}`,
      // Quoted, as a title: the label may end with a person, such as “You” (#317).
      confirmDeleteBody: (label: string) => `“${label}” will be deleted permanently. This can’t be undone.`,
    },
    synastry: {
      save: "Save comparison",
      saved: "Comparison saved.",
      saveSignIn: "Sign in or create an account to save this comparison to your journal.",
      saveHelp:
        "Saves this comparison to your journal, with today’s date: both names as shown here and both birth charts, which include when each person was born. Anyone you typed in with a name is also added to your saved people, with their birth details. Delete either if you no longer want it kept.",
      label: (a: string, b: string) => `Synastry: ${a} and ${b}`,
      // `label` is the comparison as the journal names it (people and date).
      deleteRow: (label: string) => `Delete ${label}`,
      // Quoted, as a title: the label may end with a person, such as “You” (#317).
      confirmDeleteBody: (label: string) => `“${label}” will be deleted permanently. This can’t be undone.`,
    },
    solarReturn: {
      save: "Save solar return",
      saved: "Solar return saved.",
      saveSignIn: "Sign in or create an account to save this solar return to your journal.",
      saveHelp:
        "Saves this solar return to your journal, dated by its return moment. The Sun in it sits where it was at birth, which can reveal the birthday, so delete it too if you no longer want it kept.",
      label: (year: number) => `Solar return ${year}`,
      // `label` is the return as the journal names it (year, date and person).
      deleteRow: (label: string) => `Delete ${label}`,
      // Quoted, as a title: the label may end with a person, such as “You” (#317).
      confirmDeleteBody: (label: string) => `“${label}” will be deleted permanently. This can’t be undone.`,
      leaveTitle: "Save this solar return first?",
      leaveBody:
        "This solar return isn’t in your journal yet. If you continue without saving, you’ll have to pick its year and place again. Your saved birth details aren’t affected.",
    },
    /** The Saved mark in the results bar, a link to the journal (#318). */
    inJournal: "Saved in your journal",
    saveFailed: "Couldn’t save this reading. Try again.",
    journalFull: "Your journal is full. Delete a reading to save a new one.",
    readFailed: "Couldn’t open this reading.",
    delete: "Delete reading",
    confirmDeleteTitle: "Delete this reading?",
    deleted: "Reading deleted.",
    deleteFailed: "Couldn’t delete this reading. Try again.",
    back: "Back to my journal",
    previous: "Previous readings",
    next: "More readings",
    leaveTitle: "Save today’s transits first?",
    leaveBody:
      "Today’s transits aren’t in your journal yet. If you continue without saving, you’ll lose them. Your saved birth details aren’t affected.",
    leaveChartTitle: "Save these birth details first?",
    leaveChartBody:
      "This chart’s birth details aren’t saved. If you continue without saving, you’ll have to enter them again to see this chart.",
    saveChartTitle: "Save these birth details?",
    saveChartBody: "They’ll be in My data, so you can see this chart again without entering them.",
    leaveChartFailed: "Couldn’t save these details. Try again.",
    leaveDiscard: "Don’t save",
    leaveCancel: "Cancel",
  },
  es: {
    title: "Mi diario",
    readingTitle: "Lectura guardada",
    intro: "Vuelve a las lecturas de tránsitos, las revoluciones solares y las sinastrías que has elegido guardar.",
    empty: "Todavía no has guardado ninguna lectura.",
    noMore: "No hay más lecturas aquí.",
    savedToday: "Has guardado esta lectura hoy.",
    syncFailed: "No hemos podido actualizar la lectura guardada con lo que ves ahora.",
    unavailable: "El diario no está disponible en este momento.",
    loading: "Cargando tu diario…",
    save: "Guardar lectura",
    saved: "Lectura guardada.",
    saveHelp:
      "Guarda estos tránsitos en tu diario, con la fecha de hoy. Incluye las posiciones de los planetas al nacer, que pueden revelar la fecha de nacimiento: elimina también la lectura si ya no quieres guardarla.",
    saveSignIn: "Inicia sesión o crea una cuenta para guardar esta lectura en tu diario.",
    transits: {
      label: "Tránsitos",
      deleteRow: (label: string) => `Eliminar ${label}`,
      // Plural, to agree with "Tránsitos".
      confirmDeleteBody: (label: string) => `“${label}” se eliminará permanentemente. No se puede deshacer.`,
    },
    synastry: {
      save: "Guardar comparación",
      saved: "Comparación guardada.",
      saveSignIn: "Inicia sesión o crea una cuenta para guardar esta comparación en tu diario.",
      saveHelp:
        "Guarda esta comparación en tu diario, con la fecha de hoy: los dos nombres tal como aparecen aquí y las dos cartas natales, que incluyen cuándo nació cada persona. Quien hayas escrito a mano con nombre también se añade a tus personas guardadas, con sus datos de nacimiento. Borra lo que ya no quieras conservar.",
      label: (a: string, b: string) => `Sinastría: ${a} y ${b}`,
      deleteRow: (label: string) => `Borrar ${label}`,
      confirmDeleteBody: (label: string) => `“${label}” se borrará de forma permanente. No se puede deshacer.`,
    },
    solarReturn: {
      save: "Guardar revolución solar",
      saved: "Revolución solar guardada.",
      saveSignIn: "Inicia sesión o crea una cuenta para guardar esta revolución solar en tu diario.",
      saveHelp:
        "Guarda esta revolución solar en tu diario, con la fecha de su momento de retorno. El Sol está donde estaba al nacer, lo que puede revelar el cumpleaños, así que bórrala también si ya no quieres conservarla.",
      label: (year: number) => `Revolución solar ${year}`,
      deleteRow: (label: string) => `Borrar ${label}`,
      confirmDeleteBody: (label: string) => `“${label}” se borrará de forma permanente. No se puede deshacer.`,
      leaveTitle: "¿Guardar antes esta revolución solar?",
      leaveBody:
        "Esta revolución solar todavía no está en tu diario. Si continúas sin guardar, tendrás que elegir de nuevo su año y su lugar. Tus datos de nacimiento guardados no se ven afectados.",
    },
    inJournal: "Guardada en tu diario",
    saveFailed: "No hemos podido guardar esta lectura. Inténtalo de nuevo.",
    journalFull: "Tu diario está lleno. Elimina una lectura para guardar una nueva.",
    readFailed: "No hemos podido abrir esta lectura.",
    delete: "Eliminar lectura",
    confirmDeleteTitle: "¿Eliminar esta lectura?",
    deleted: "Lectura eliminada.",
    deleteFailed: "No hemos podido eliminar esta lectura. Inténtalo de nuevo.",
    back: "Volver a mi diario",
    previous: "Lecturas anteriores",
    next: "Más lecturas",
    leaveTitle: "¿Guardar antes los tránsitos de hoy?",
    leaveBody:
      "Los tránsitos de hoy todavía no están en tu diario. Si sigues sin guardarlos, los perderás. Tus datos de nacimiento guardados no cambian.",
    leaveChartTitle: "¿Guardar antes estos datos de nacimiento?",
    leaveChartBody:
      "Los datos de nacimiento de esta carta no están guardados. Si sigues sin guardarlos, tendrás que volver a introducirlos para ver esta carta.",
    saveChartTitle: "¿Guardar estos datos de nacimiento?",
    saveChartBody: "Estarán en Mis datos, así podrás ver esta carta de nuevo sin volver a introducirlos.",
    leaveChartFailed: "No hemos podido guardar estos datos. Inténtalo de nuevo.",
    leaveDiscard: "No guardar",
    leaveCancel: "Cancelar",
  },
} as const;
