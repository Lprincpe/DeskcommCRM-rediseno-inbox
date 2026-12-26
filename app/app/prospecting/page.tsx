import { redirect } from "next/navigation";
import { tituloDaTela } from "@/lib/i18n/titulo";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ProspectingClient } from "./_client";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Prospecção"));
export default async function ProspectingPage() {
  const user = await requireAuth();
  const org = await resolveActiveOrg(user);
  if (org?.role !== "admin") redirect("/403");
  return <ProspectingClient />;
}
