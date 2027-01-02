import type { DatosOficio, DatosTrabajo } from '../../src/publicaciones/tipos.ts';

/** Todo es inventado. Los correos example.com no existen: nadie recibe nada. */
export interface PersonaDemo {
  nombre: string;
  comuna: string;
  /** Inventado: desde 40 millones no se asignan a personas. null si no se verifica. */
  rut: string | null;
  /** false: sus documentos de muestra quedan en revisión, para mostrar el panel. */
  aprobada?: boolean;
}

export const PERSONAS = {
  administracion: { nombre: 'Administración Demo', comuna: 'Macul', rut: null },
  // Contratan
  rosa: { nombre: 'Rosa Ejemplo', comuna: 'Ñuñoa', rut: '45000001-9' },
  tomas: { nombre: 'Tomás Ejemplo', comuna: 'La Reina', rut: '45000002-7' },
  elena: { nombre: 'Elena Ejemplo', comuna: 'Macul', rut: '45000003-5' },
  // Trabajan
  hugo: { nombre: 'Hugo Ejemplo', comuna: 'Macul', rut: '45000004-3' },
  marta: { nombre: 'Marta Ejemplo', comuna: 'Ñuñoa', rut: '45000005-1' },
  ivan: { nombre: 'Iván Ejemplo', comuna: 'Peñalolén', rut: '45000006-K' },
  paula: { nombre: 'Paula Ejemplo', comuna: 'Providencia', rut: '45000007-8' },
  // Espera que la revisen
  camila: { nombre: 'Camila Ejemplo', comuna: 'Santiago Centro', rut: '45000008-6', aprobada: false },
} satisfies Record<string, PersonaDemo>;

export type Clave = keyof typeof PERSONAS;

export const correoDe = (clave: Clave) => `${clave}@example.com`;

interface Publicacion {
  /** ID fijo de 20 letras y números: repetir el comando no duplica nada. */
  id: string;
  autor: Clave;
  /** Nombre del dibujo en scripts/demo/fotos. */
  foto: string;
  /** false: queda en revisión. */
  aprobada?: boolean;
}

export interface OficioDemo extends Publicacion {
  datos: DatosOficio;
}

export const OFICIOS: OficioDemo[] = [
  {
    id: 'demoOficio0000000001',
    autor: 'hugo',
    foto: 'gasfiteria',
    datos: {
      titulo: 'Gasfitería a domicilio',
      descripcion: 'Filtraciones, llaves, calefont y destape de cañerías. Llevo mis herramientas.',
      categoria: 'Gasfitería',
      comuna: 'Macul',
      monto: 25000,
    },
  },
  {
    id: 'demoOficio0000000002',
    autor: 'marta',
    foto: 'pintura',
    datos: {
      titulo: 'Pintura de interiores',
      descripcion: 'Piezas, living y cielos. Protejo los muebles y dejo todo limpio al terminar.',
      categoria: 'Pintura',
      comuna: 'Ñuñoa',
      monto: 60000,
    },
  },
  {
    id: 'demoOficio0000000003',
    autor: 'ivan',
    foto: 'jardineria',
    datos: {
      titulo: 'Jardines y podas',
      descripcion: 'Corte de pasto, poda de arbustos y riego. También mantención mensual.',
      categoria: 'Jardinería',
      comuna: 'Peñalolén',
      monto: 30000,
    },
  },
  {
    id: 'demoOficio0000000004',
    autor: 'paula',
    foto: 'aseo',
    datos: {
      titulo: 'Aseo profundo de departamentos',
      descripcion: 'Limpieza de cocina, baños y vidrios. Ideal antes o después de una mudanza.',
      categoria: 'Aseo y limpieza',
      comuna: 'Providencia',
      monto: 35000,
    },
  },
  {
    id: 'demoOficio0000000005',
    autor: 'hugo',
    foto: 'cerrajeria',
    aprobada: false,
    datos: {
      titulo: 'Cambio de chapas',
      descripcion: 'Instalo y cambio chapas de puertas interiores y exteriores.',
      categoria: 'Cerrajería',
      comuna: 'Macul',
      monto: 20000,
    },
  },
];

interface Mensaje {
  de: 'empleador' | 'trabajador';
  texto: string;
}

interface Nota {
  nota: number;
  comentario: string;
}

/** Un chat con quien postuló, y hasta dónde llegó. Cada paso necesita el anterior. */
export interface ConversacionDemo {
  trabajador: Clave;
  mensajes: Mensaje[];
  oferta?: { monto: number; enDias: number };
  aceptada?: true;
  reclamo?: { motivo: string; detalle: string };
  /** Ambos lo marcaron realizado y se calificaron. */
  calificaciones?: { alTrabajador: Nota; alEmpleador: Nota };
}

export interface TrabajoDemo extends Publicacion {
  datos: Omit<DatosTrabajo, 'fecha'>;
  conversaciones?: ConversacionDemo[];
}

// Sin fecha ("a convenir"): así la demo no vence.
export const TRABAJOS: TrabajoDemo[] = [
  {
    id: 'demoTrabajo000000001',
    autor: 'rosa',
    foto: 'gasfiteria',
    datos: {
      titulo: 'Cambiar llave de la cocina',
      descripcion: 'La llave gotea hace una semana. Ya compré la nueva, falta instalarla.',
      categoria: 'Gasfitería',
      comuna: 'Ñuñoa',
      monto: 30000,
    },
    conversaciones: [
      {
        trabajador: 'hugo',
        mensajes: [
          { de: 'trabajador', texto: 'Hola, puedo ir esta semana. ¿La llave es de pared o de mesón?' },
          { de: 'empleador', texto: 'Hola, es de mesón. ¿Podría ser en la mañana?' },
          { de: 'trabajador', texto: 'Sí, desde las 9:30 me acomoda.' },
        ],
        oferta: { monto: 32000, enDias: 20 },
        aceptada: true,
        calificaciones: {
          alTrabajador: { nota: 5, comentario: 'Llegó a la hora y dejó todo funcionando.' },
          alEmpleador: { nota: 5, comentario: 'Muy clara con lo que necesitaba.' },
        },
      },
    ],
  },
  {
    id: 'demoTrabajo000000002',
    autor: 'tomas',
    foto: 'pintura',
    datos: {
      titulo: 'Pintar un dormitorio',
      descripcion: 'Pieza de 3 por 4 metros, color blanco. La pintura la pongo yo.',
      categoria: 'Pintura',
      comuna: 'La Reina',
      monto: 90000,
    },
    conversaciones: [
      {
        trabajador: 'marta',
        mensajes: [
          { de: 'trabajador', texto: 'Hola, me demoro un día y medio con dos manos de pintura.' },
          { de: 'empleador', texto: 'Perfecto, la pieza ya está desocupada.' },
        ],
        oferta: { monto: 95000, enDias: 20 },
        aceptada: true,
        calificaciones: {
          alTrabajador: { nota: 4, comentario: 'Muy buen acabado. Se demoró un poco más.' },
          alEmpleador: { nota: 5, comentario: 'Tenía todo listo para empezar.' },
        },
      },
    ],
  },
  {
    id: 'demoTrabajo000000003',
    autor: 'elena',
    foto: 'gasfiteria',
    datos: {
      titulo: 'Destapar desagüe del baño',
      descripcion: 'El agua de la ducha baja muy lento. Necesito revisar la cañería.',
      categoria: 'Gasfitería',
      comuna: 'Macul',
      monto: 35000,
    },
    conversaciones: [
      {
        trabajador: 'hugo',
        mensajes: [{ de: 'trabajador', texto: 'Hola, llevo máquina para destapar. Puedo mañana.' }],
        oferta: { monto: 35000, enDias: 20 },
        aceptada: true,
        calificaciones: {
          alTrabajador: { nota: 4, comentario: 'Solucionó el problema y explicó la causa.' },
          alEmpleador: { nota: 4, comentario: 'Buena comunicación.' },
        },
      },
    ],
  },
  {
    id: 'demoTrabajo000000004',
    autor: 'rosa',
    foto: 'jardineria',
    datos: {
      titulo: 'Podar arbustos del antejardín',
      descripcion: 'Son cuatro arbustos de un metro y medio. Hay que retirar las ramas.',
      categoria: 'Jardinería',
      comuna: 'Ñuñoa',
      monto: 40000,
    },
    conversaciones: [
      {
        trabajador: 'ivan',
        mensajes: [
          { de: 'trabajador', texto: 'Hola, incluyo el retiro de las ramas en el precio.' },
          { de: 'empleador', texto: 'Excelente, te envío la oferta.' },
        ],
        oferta: { monto: 40000, enDias: 20 },
        aceptada: true,
      },
    ],
  },
  {
    id: 'demoTrabajo000000005',
    autor: 'elena',
    foto: 'aseo',
    datos: {
      titulo: 'Limpieza después de una mudanza',
      descripcion: 'Departamento vacío de dos dormitorios. Cocina, baños y vidrios.',
      categoria: 'Aseo y limpieza',
      comuna: 'Macul',
      monto: 50000,
    },
    conversaciones: [
      {
        trabajador: 'paula',
        mensajes: [{ de: 'trabajador', texto: 'Hola, llevo los productos. Serían unas cinco horas.' }],
        oferta: { monto: 50000, enDias: 20 },
        aceptada: true,
        reclamo: {
          motivo: 'El trabajo quedó mal o incompleto',
          detalle: 'Faltó limpiar los vidrios y no hemos podido acordar otra visita.',
        },
      },
    ],
  },
  {
    id: 'demoTrabajo000000006',
    autor: 'tomas',
    foto: 'electricidad',
    datos: {
      titulo: 'Instalar dos lámparas de techo',
      descripcion: 'Living y comedor. Las lámparas ya están compradas y hay escalera.',
      categoria: 'Electricidad',
      comuna: 'La Reina',
      monto: 45000,
    },
    conversaciones: [
      {
        trabajador: 'ivan',
        mensajes: [
          { de: 'trabajador', texto: 'Hola, ¿los techos son de losa o de volcanita?' },
          { de: 'empleador', texto: 'Son de losa.' },
        ],
        oferta: { monto: 48000, enDias: 60 },
      },
      {
        trabajador: 'hugo',
        mensajes: [{ de: 'trabajador', texto: 'Hola, tengo disponibilidad toda la semana.' }],
      },
    ],
  },
  {
    id: 'demoTrabajo000000007',
    autor: 'rosa',
    foto: 'mudanzas',
    datos: {
      titulo: 'Flete de un refrigerador',
      descripcion: 'Desde Ñuñoa a Providencia. Segundo piso sin ascensor, somos dos para ayudar.',
      categoria: 'Mudanzas y fletes',
      comuna: 'Ñuñoa',
      monto: 35000,
    },
  },
  {
    id: 'demoTrabajo000000008',
    autor: 'elena',
    foto: 'carpinteria',
    datos: {
      titulo: 'Armar un clóset',
      descripcion: 'Clóset de tres puertas que viene en caja con instrucciones.',
      categoria: 'Carpintería',
      comuna: 'Macul',
      monto: 40000,
    },
  },
  {
    id: 'demoTrabajo000000009',
    autor: 'tomas',
    foto: 'cerrajeria',
    aprobada: false,
    datos: {
      titulo: 'Cambiar la chapa de la reja',
      descripcion: 'La llave se traba al girar. La reja da a la calle.',
      categoria: 'Cerrajería',
      comuna: 'La Reina',
      monto: 30000,
    },
  },
];
