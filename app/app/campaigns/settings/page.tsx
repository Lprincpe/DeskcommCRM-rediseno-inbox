import { ConfiguracaoDeCampanhas } from "./_client";
import { tituloDaTela } from "@/lib/i18n/titulo";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Configuração de campanhas"));

export default function ConfiguracaoDeCampanhasPage() {
  return <ConfiguracaoDeCampanhas />;
}
