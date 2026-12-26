import { tituloDaTela } from "@/lib/i18n/titulo";
import { VistaDaPagina } from "@/components/inbox/VistaDaPagina";
import { ContactsListClient } from "./_client";

export const dynamic = "force-dynamic";
// Voltar a esta tela em até 3 min reaproveita o que já veio; os dados são pedidos pelo navegador.
export const unstable_dynamicStaleTime = 180;
export const generateMetadata = tituloDaTela((t) => t("Contatos"));

export default function ContactsPage() {
  return (
    <VistaDaPagina>
      <ContactsListClient />
    </VistaDaPagina>
  );
}
