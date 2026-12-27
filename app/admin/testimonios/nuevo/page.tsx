import { getSiguienteOrdenAction } from "../actions";
import NuevoTestimonioForm from "./NuevoTestimonioForm";

export default async function NuevoTestimonioPage() {
  return <NuevoTestimonioForm initialOrder={await getSiguienteOrdenAction()} />;
}
