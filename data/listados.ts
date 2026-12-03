import type { PropertyCharacteristics, PropertyType } from "../lib/property-characteristics";

export type TipoNegocio = "venta" | "renta";
export type TipoPropiedad = PropertyType;

export type EstadoPropiedad =
  | "disponible"
  | "coming_soon"
  | "bajo_contrato"
  | "vendida"
  | "rentada";

export type OrigenListado = "propio" | "co_broke" | "externo";

export interface Propiedad {
  id: string;
  slug: string;
  titulo: string;
  descripcion: string;
  municipio: string;
  precio: number;
  tipoNegocio: TipoNegocio;
  tipoPropiedad: TipoPropiedad;
  characteristics: PropertyCharacteristics;
  estado: EstadoPropiedad;
  imagenes: string[];
  destacado?: boolean;
  origen_listado: OrigenListado;
  corredor_colaborador_nombre?: string;
  corredor_colaborador_empresa?: string;
  corredor_colaborador_contacto?: string;
  enlace_original?: string;
  permiso_publicar_web: boolean;
  permiso_usar_fotos: boolean;
  notas_internas?: string;
}
