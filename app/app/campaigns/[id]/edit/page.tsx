import { EditarCampanha } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Editar campanha"));

export default async function EditarCampanhaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditarCampanha id={id} />;
}
