"use client";

/** Quem importa e apaga em massa. Desligada = só gerente. A chave salva no clique. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { definirImportarEApagar } from "@/app/actions/settings/definirImportarEApagar";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/hooks/i18n/useT";

const ERRO: Record<string, string> = {
  unauthenticated: "Sua sessão expirou. Entre de novo.",
  forbidden_tenant: "Você não está em nenhuma organização ativa.",
  forbidden_role: "Só um administrador da organização pode mudar esta opção.",
  mfa_required: "Confirme o segundo fator para salvar esta mudança.",
};

export function ImportarEApagar({ liberado }: { liberado: boolean }) {
  const t = useT();
  const router = useRouter();
  const [valor, setValor] = useState(liberado);
  const [isPending, startTransition] = useTransition();

  function mudar(novo: boolean) {
    setValor(novo);
    startTransition(async () => {
      const r = await definirImportarEApagar(novo);
      if (r.ok) {
        toast.success(t("Opção salva."));
        router.refresh();
        return;
      }
      setValor(!novo);
      toast.error(t(ERRO[r.error] ?? "Não consegui salvar agora."));
    });
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="agent_bulk_import_delete">{t("Atendentes podem importar e apagar em massa")}</Label>
          <p className="max-w-2xl text-xs text-muted-foreground">
            {t(
              "Desligado, só gerentes e administradores importam listas e apagam vários negócios de uma vez. O atendente continua podendo apagar um por um.",
            )}
          </p>
        </div>
        <Switch
          id="agent_bulk_import_delete"
          checked={valor}
          disabled={isPending}
          onCheckedChange={mudar}
        />
      </div>
    </Card>
  );
}
