"use client";

/** A conversa fica não lida até alguém responder. A chave salva no clique. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { definirPendenteAteResponder } from "@/app/actions/settings/definirPendenteAteResponder";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/hooks/i18n/useT";

export function PendenteAteResponder({ ligado, podeMudar }: { ligado: boolean; podeMudar: boolean }) {
  const t = useT();
  const router = useRouter();
  const [valor, setValor] = useState(ligado);
  const [salvando, startTransition] = useTransition();

  function mudar(novo: boolean) {
    setValor(novo);
    startTransition(async () => {
      if ((await definirPendenteAteResponder(novo)).ok) {
        toast.success(t("Opção salva."));
        router.refresh();
        return;
      }
      setValor(!novo);
      toast.error(t("Não consegui salvar agora."));
    });
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="pendente_ate_responder">{t("Manter como não lida até alguém responder")}</Label>
          <p className="max-w-2xl text-xs text-muted-foreground">
            {t(
              "Abrir, assumir ou transferir a conversa não a tira das não lidas. Ela sai quando alguém responde, ou por \"Marcar como lida\".",
            )}
          </p>
        </div>
        <Switch id="pendente_ate_responder" checked={valor} disabled={!podeMudar || salvando} onCheckedChange={mudar} />
      </div>
    </Card>
  );
}
