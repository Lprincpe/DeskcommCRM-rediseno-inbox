import { portaDosHoteis } from "./_porta";
import { ListaDeHoteis } from "./_components/ListaDeHoteis";
import { tituloDaTela } from "@/lib/i18n/titulo";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Hotéis"));

export default async function HoteisPage() {
  await portaDosHoteis();
  return <ListaDeHoteis />;
}
