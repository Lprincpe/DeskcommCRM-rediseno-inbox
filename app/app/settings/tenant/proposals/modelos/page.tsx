import { redirect } from "next/navigation";

import { tituloDaTela } from "@/lib/i18n/titulo";
import { CabecalhoDaSubTela } from "@/components/settings/CabecalhoDaSubTela";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ModelosDeProposta } from "./_client";

export const generateMetadata = tituloDaTela((t) => t("Modelos de proposta"));

export default async function ModelosDePropostaPage() {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-6 pt-6">
        <CabecalhoDaSubTela idioma={user.idioma} />
      </div>
      <ModelosDeProposta />
    </>
  );
}
