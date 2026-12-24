/** Every text that a user can read, in Spanish (Argentina). */
export const texts = {
  app: {
    name: 'Kafka Ticketing',
    skipToContent: 'Ir al contenido',
    demoNotice: 'Demo sin autenticación: cambiar de rol no es una medida de seguridad.',
    loading: 'Cargando…',
    retry: 'Reintentar',
    backHome: 'Volver al inicio',
  },
  nav: {
    label: 'Principal',
    events: 'Eventos',
    tickets: 'Mis entradas',
    organizer: 'Organización',
    operator: 'Estado del sistema',
    deadLetters: 'Mensajes fallidos',
    lab: 'Laboratorio',
    about: 'Cómo funciona',
    changeRole: 'Cambiar rol',
  },
  roles: {
    buyer: 'Compra',
    organizer: 'Organización',
    operator: 'Operación',
  },
  buyers: { ana: 'Ana', bruno: 'Bruno', carla: 'Carla' },
  home: {
    title: 'Un asiento, una sola venta',
    intro:
      'Muchas personas pueden pedir el mismo asiento a la vez, pero solo una se lo queda. Elegí desde dónde querés verlo.',
    twoTabs:
      'Abrí la app en dos pestañas y elegí una persona distinta en cada una para que compitan por un asiento.',
    buyersTitle: 'Comprar una entrada',
    buyersDescription: 'Cada persona tiene sus propios pedidos.',
    staffTitle: 'Trabajar detrás de escena',
    staffDescription: 'Algunas pantallas piden la clave de administración.',
    organizerDescription: 'Crear eventos y ver su ocupación.',
    operatorDescription: 'Revisar servicios y mensajes fallidos.',
    enterAs: (name: string) => `Entrar como ${name}`,
  },
  access: {
    wrongRoleTitle: 'Esta pantalla es de otro rol',
    wrongRole: (role: string) => `Para verla, cambiá al rol ${role}.`,
    switchTo: (name: string) => `Seguir como ${name}`,
    keyTitle: 'Clave de administración',
    keyDescription:
      'Se guarda solo en esta pestaña y se borra al cerrarla. Organización y Operación usan la misma.',
    keyLabel: 'Clave',
    keySubmit: 'Continuar',
    keyChecking: 'Comprobando…',
    keyRequired: 'Escribí la clave.',
    keyInvalidCharacters: 'La clave solo puede tener letras, números y símbolos comunes.',
    keyRejected: 'La clave no es correcta.',
    forgetKey: 'Olvidar clave',
  },
  comingSoon: {
    title: (screen: string) => `${screen}: próximamente`,
    description: 'Esta pantalla todavía no está hecha. No mostramos datos inventados en su lugar.',
  },
  notFound: {
    title: 'No encontramos esta página',
    description: 'Puede que el enlace esté mal escrito.',
  },
  errors: {
    crashTitle: 'Algo falló en la app',
    crashDescription: 'Tus pedidos están guardados en el servidor. Recargá la página para seguir.',
    reload: 'Recargar',
    noConnection: 'No pudimos conectarnos con el servidor. Revisá que esté funcionando.',
    unavailable: 'El servicio no está disponible en este momento. Probá de nuevo en unos segundos.',
    unexpected: (code: string) => `El servidor respondió con un error (${code}).`,
  },
  events: {
    title: 'Eventos',
    search: 'Buscar por nombre',
    empty: 'Todavía no hay eventos a la venta.',
    noResults: (text: string) => `Ningún evento se llama "${text}".`,
    limited: (count: number) =>
      `Mostramos los primeros ${count} eventos. La búsqueda solo mira esos.`,
    availability: (available: number, total: number) =>
      available === 0 ? 'Agotado por ahora' : `${available} de ${total} asientos disponibles`,
    availabilityLoading: 'Consultando asientos…',
    availabilityError: 'No pudimos consultar los asientos.',
    choose: 'Elegir asiento',
  },
  seats: {
    title: 'Elegí tu asiento',
    map: 'Mapa de asientos',
    stage: 'Escenario',
    help: 'Con el teclado: flechas para moverte, Inicio y Fin para ir a los extremos, Enter para elegir.',
    available: 'Disponible',
    selected: 'Elegido',
    own: 'Tuyo',
    held: 'Reservado',
    sold: 'Vendido',
    seatLabel: (label: string, status: string, price: string) =>
      `Asiento ${label}, ${status.toLowerCase()}, ${price}`,
    count: (available: number, held: number, sold: number) =>
      `Disponibles: ${available}. Reservados: ${held}. Vendidos: ${sold}.`,
    changes: ({ AVAILABLE, HELD, SOLD }: Record<'AVAILABLE' | 'HELD' | 'SOLD', number>) =>
      `Cambios de otras personas: ${[
        HELD && `${HELD} ${HELD === 1 ? 'reservado' : 'reservados'}`,
        SOLD && `${SOLD} ${SOLD === 1 ? 'vendido' : 'vendidos'}`,
        AVAILABLE && `${AVAILABLE} ${AVAILABLE === 1 ? 'liberado' : 'liberados'}`,
      ]
        .filter(Boolean)
        .join(', ')}.`,
    stale: (time: string) => `No podemos actualizar el mapa. Es el de las ${time}.`,
    notFoundTitle: 'No encontramos este evento',
    notFound: 'Puede que el enlace esté mal escrito.',
  },
  booking: {
    title: 'Tu compra',
    choose: 'Elegí un asiento disponible en el mapa.',
    seat: (label: string) => `Asiento ${label}`,
    submit: (label: string) => `Reservar ${label}`,
    note: 'Vas a tener 2 minutos para pagarlo desde que quede reservado.',
    sending: 'Enviando…',
    retrying: (attempt: number) => `Sin respuesta. Reintento ${attempt} de 3…`,
    rateLimited: (seconds: number) =>
      `Hiciste muchos pedidos seguidos. Volvemos a intentar en ${seconds} s.`,
    rateLimitedError: 'Hiciste muchos pedidos seguidos. Esperá unos segundos y probá de nuevo.',
    seatLost: 'Otra persona se quedó con ese asiento, o lo está pidiendo ahora. Elegí otro.',
    seatTaken: (label: string) => `El asiento ${label} ya no está disponible. Elegí otro.`,
    keyReused: 'No pudimos repetir la compra. Elegí el asiento de nuevo.',
    unansweredTitle: (label: string) => `No sabemos si se reservó el asiento ${label}`,
    unanswered:
      'El servidor no llegó a responder. Repetir es seguro: si el pedido ya existe, vas a recibir el mismo.',
    repeat: 'Repetir el pedido',
    forget: 'Dejarlo así',
    activeTitle: 'Ya tenés un pedido para este evento',
    active: 'Cada persona puede comprar un asiento por evento.',
    openActive: 'Ver mi pedido',
  },
  payment: {
    timeLeft: 'Tiempo para pagar',
    checking: 'Consultando si el pedido sigue vigente…',
    lastChance: 'El plazo está terminando, pero tu pedido sigue vigente.',
    announce: (seconds: number) => `Quedan ${seconds} segundos para pagar.`,
    submit: (price: string) => `Pagar ${price}`,
    submitWithoutPrice: 'Pagar',
    sending: 'Enviando el pago…',
    demoTitle: 'Elegir el resultado (solo demo)',
    demoHelp: 'El servidor simula el cobro. Los dos últimos tardan unos 40 segundos.',
    scenarios: {
      '': 'Según la configuración del servidor',
      APPROVED: 'Aprobado',
      DECLINED: 'Rechazado',
      TIMEOUT: 'Sin respuesta del banco',
      UNAVAILABLE: 'Banco caído',
    },
    demoDisabled: 'El servidor no permite elegir el resultado. Usá el que tiene configurado.',
  },
  tickets: {
    title: 'Mis entradas',
    empty: 'Todavía no compraste nada.',
    emptyAction: 'Ver eventos',
    queueNote: 'Un pedido aparece acá cuando sale de la fila.',
    open: 'Ver pedido',
    technical: 'Datos técnicos',
    idempotencyKey: 'Clave de idempotencia',
    createdAt: 'Pedido el',
    limited: 'Mostramos los 100 pedidos más recientes.',
  },
  lab: {
    title: 'Laboratorio de concurrencia',
    intro:
      'Manda pedidos reales al servidor y comprueba que ningún asiento se venda dos veces. Es una demostración, no una prueba de carga: el navegador manda unos pocos pedidos a la vez y el resto espera su turno.',
    experiments: 'Elegí un experimento',
    kinds: {
      'one-seat': {
        title: 'Muchas personas, un asiento',
        expected: 'Una sola persona lo consigue.',
        count: 'Cantidad de personas',
      },
      'one-key': {
        title: 'Una persona repite el mismo pedido',
        expected: 'Todas las respuestas traen el mismo pedido.',
        count: 'Cantidad de envíos',
      },
      'two-seats': {
        title: 'Una persona, dos asientos',
        expected: 'Consigue uno, y el otro pedido se rechaza.',
        count: '',
      },
    },
    countHelp: (min: number, max: number) => `Entre ${min} y ${max}.`,
    countInvalid: (min: number, max: number) => `Escribí un número entero entre ${min} y ${max}.`,
    event: 'Evento',
    seat: 'Asiento',
    noSeats: 'Este evento no tiene asientos libres suficientes. Elegí otro.',
    noEvents: 'No hay eventos. Creá uno para usar el laboratorio.',
    pay: 'Pagar el pedido que gane',
    payHelp: 'Vende el asiento para siempre. Sin esto, se libera a los 2 minutos.',
    run: 'Empezar',
    running: 'En curso…',
    phases: {
      sending: (answered: number, total: number) => `Respondidos: ${answered} de ${total}`,
      waiting: 'Esperando a que los pedidos salgan de la fila…',
      paying: 'Pagando el pedido que ganó…',
      checking: 'Comprobando los asientos…',
    },
    responses: 'Qué respondió el servidor',
    outcomes: 'Cómo terminaron los pedidos',
    accepted: 'Aceptado en la fila (202)',
    noAnswer: 'Sin respuesta',
    codes: {
      seat_unavailable: 'Asiento no disponible (409)',
      rate_limited: 'Demasiados pedidos (429)',
      service_unavailable: 'Servicio no disponible (503)',
    } as Partial<Record<string, string>>,
    distinctOrders: (count: number) =>
      count === 1 ? 'Hay 1 pedido distinto.' : `Hay ${count} pedidos distintos.`,
    verdicts: {
      passed: 'Se cumplió',
      failed: 'No se cumplió',
      inconclusive: 'No se puede asegurar',
    },
    explanations: {
      'one-winner': 'Exactamente un pedido se quedó con el asiento.',
      'same-order': 'Todos los envíos recibieron el mismo pedido.',
      'one-active-order':
        'Un pedido consiguió su asiento y el otro se rechazó por tener uno activo.',
      'sold-twice': 'Más de un pedido tiene el mismo asiento.',
      'different-orders': 'La misma clave creó pedidos distintos.',
      'two-active-orders': 'Una persona tiene dos pedidos activos para el mismo evento.',
      'no-winner':
        'Ningún pedido tiene el asiento. Puede que otra persona lo haya pedido durante la prueba, o que el pago no se haya aprobado.',
      incomplete: 'Faltaron respuestas, o algún pedido no salió de la fila a tiempo.',
      'seat-mismatch': 'El mapa de asientos todavía no coincide con el pedido que ganó.',
    },
    seatStatus: (label: string, status: string) => `Asiento ${label}: ${status.toLowerCase()}`,
  },
  order: {
    title: 'Tu pedido',
    orderId: 'Número de pedido',
    updatedAt: 'Último cambio',
    reason: 'Motivo',
    notFoundTitle: 'No encontramos este pedido',
    notFound: (name: string) => `No existe, o no es de ${name}. Cada persona ve solo sus pedidos.`,
    queuePosition: (position: number) => `Tu lugar en la fila: ${position}`,
    queueUnknown: 'Calculando tu lugar en la fila…',
    chooseAnother: 'Elegir otro asiento',
    seeTickets: 'Ver mis entradas',
    otherOrder: 'Ver el pedido que ya tenés',
    history: 'Cambios recibidos en esta pestaña',
    status: {
      QUEUED: {
        label: 'En la fila',
        description: 'Recibimos tu pedido. El asiento todavía no está reservado.',
      },
      REJECTED: {
        label: 'Rechazado',
        description: 'No pudimos darte el asiento. No se te cobró nada.',
      },
      PENDING_PAYMENT: {
        label: 'Falta pagar',
        description: 'El asiento está reservado para vos hasta que se cumpla el plazo.',
      },
      PAYMENT_PROCESSING: {
        label: 'Procesando el pago',
        description:
          'Estamos cobrando. Puede tardar alrededor de un minuto si hay que reintentar. Tu asiento sigue reservado.',
      },
      PAYMENT_REVIEW: {
        label: 'Pago en revisión',
        description:
          'Todavía no sabemos si el cobro se hizo. Tu asiento sigue reservado y no tenés que pagar de nuevo.',
      },
      CONFIRMED: { label: 'Confirmado', description: 'La entrada es tuya.' },
      PAYMENT_FAILED: {
        label: 'Pago rechazado',
        description: 'El pago no se aprobó y el asiento quedó libre. Podés intentar otra compra.',
      },
      EXPIRED: {
        label: 'Vencido',
        description: 'El plazo para pagar terminó y el asiento quedó libre.',
      },
    },
    reasons: {
      SEAT_UNAVAILABLE: 'Otra persona consiguió el asiento antes.',
      ACTIVE_ORDER_EXISTS: 'Ya tenés un pedido activo para este evento.',
      CANCELLED_BY_OPERATOR: 'Operación canceló el pedido después de revisar el pago.',
    } as Partial<Record<string, string>>,
    connection: {
      connecting: 'Conectando…',
      live: 'En vivo',
      reconnecting: 'Reconectando…',
      polling: 'Actualizando cada 3 segundos',
      offline: 'Sin conexión. Mostramos el último estado conocido',
      paused: 'En pausa',
      closed: 'Estado final',
    },
  },
  about: {
    title: 'Cómo funciona esta demo',
    sections: [
      {
        title: 'Los roles no son seguridad',
        body: [
          'El backend todavía no tiene usuarios ni contraseñas: confía en el identificador que le manda la app. Elegir un rol solo ordena las pantallas.',
          'La única protección real es la clave de administración, que el servidor comprueba en cada pedido.',
        ],
      },
      {
        title: 'Qué se guarda en este navegador',
        body: [
          'El rol y la clave quedan en esta pestaña y se borran al cerrarla. Los identificadores de Ana, Bruno y Carla quedan en el navegador, para que vuelvas a encontrar sus pedidos.',
        ],
      },
      {
        title: 'Los pagos son simulados',
        body: [
          'No hay tarjetas ni cobros reales. El servidor puede simular fallas con PAYMENT_DECLINE_RATE, PAYMENT_UNAVAILABLE_RATE y PAYMENT_TIMEOUT_RATE, que van de 0 (nunca) a 1 (siempre). Se cambian en el archivo .env del backend y se aplican al reiniciar el servicio payment-worker.',
        ],
      },
      {
        title: 'Qué pasa al descartar un mensaje fallido',
        body: [
          'Descartar un mensaje lo saca de la lista de pendientes, pero no cambia el pedido ni libera el asiento. Si el pedido está en revisión, el asiento puede quedar reservado hasta que alguien de Operación lo resuelva: el vencimiento automático solo alcanza a los pedidos que faltan pagar.',
        ],
      },
    ],
  },
} as const;
