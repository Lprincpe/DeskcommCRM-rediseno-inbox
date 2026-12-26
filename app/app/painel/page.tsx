import { redirect } from "next/navigation";

import { tituloDaTela } from "@/lib/i18n/titulo";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { PainelDeAtendimento } from "./_components/PainelDeAtendimento";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Painel de atendimento"));

export default async function PainelPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  return <PainelDeAtendimento />;
}
