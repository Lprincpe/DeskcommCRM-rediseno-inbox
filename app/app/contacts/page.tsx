import { tituloDaTela } from "@/lib/i18n/titulo";
import { VistaDaPagina } from "@/components/inbox/VistaDaPagina";
import { ContactsListClient } from "./_client";

export const dynamic = "force-dynamic";
export const generateMetadata = tituloDaTela((t) => t("Contatos"));

export default function ContactsPage() {
  return (
    <VistaDaPagina>
      <ContactsListClient />
    </VistaDaPagina>
  );
}
