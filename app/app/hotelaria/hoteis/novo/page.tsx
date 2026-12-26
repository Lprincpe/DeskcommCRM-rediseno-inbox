import { portaDosHoteis } from "../_porta";
import { NovoHotel } from "../_components/NovoHotel";
import { tituloDaTela } from "@/lib/i18n/titulo";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Cadastrar hotel"));

export default async function NovoHotelPage() {
  await portaDosHoteis();
  return <NovoHotel />;
}
