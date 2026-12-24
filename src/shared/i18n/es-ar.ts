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
  order: {
    title: 'Tu pedido',
    orderId: 'Número de pedido',
    updatedAt: 'Último cambio',
    reason: 'Motivo',
    notFoundTitle: 'No encontramos este pedido',
    notFound: (name: string) => `No existe, o no es de ${name}. Cada persona ve solo sus pedidos.`,
    queuePosition: (position: number) => `Tu lugar en la fila: ${position}`,
    queueUnknown: 'Calculando tu lugar en la fila…',
    heldUntil: (time: string) => `Reservado hasta las ${time}`,
    paymentComingSoon: 'El botón de pago llega en la próxima versión de la app.',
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
          'Descartar un mensaje lo saca de la lista de pendientes, pero no cambia el pedido ni libera el asiento. Si el pedido está en revisión, el asiento puede quedar reservado hasta que alguien intervenga a mano: el vencimiento automático solo alcanza a los pedidos que faltan pagar.',
        ],
      },
    ],
  },
} as const;
