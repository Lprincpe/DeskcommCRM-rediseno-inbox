"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/hooks/i18n/useT";
import { assinarManterNaoLida, gravarManterNaoLida, lerManterNaoLida } from "@/lib/inbox/manter-nao-lida";
import {
  assinarTempoDoAviso,
  gravarTempoDoAviso,
  lerEscolhaDoTempo,
  TEMPOS_DO_AVISO,
} from "@/lib/notifications/tempo-do-aviso";

export function TempoDoAvisoDeMensagem() {
  const t = useT();
  const escolha = useSyncExternalStore(assinarTempoDoAviso, lerEscolhaDoTempo, () => "2" as const);
  const manter = useSyncExternalStore(assinarManterNaoLida, lerManterNaoLida, () => true);
  return (
    <Card className="flex flex-col gap-3 p-6">
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>{t("Manter como não lida até alguém responder")}</span>
        <Switch checked={manter} onCheckedChange={gravarManterNaoLida} />
      </label>
      <div>
        <p className="text-sm font-medium">{t("Tempo do aviso de mensagem na tela")}</p>
        <p className="text-xs text-muted-foreground">{t("Vale para este aparelho.")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {TEMPOS_DO_AVISO.map((opcao) => (
          <Button
            key={opcao.valor}
            type="button"
            size="sm"
            variant={escolha === opcao.valor ? "default" : "outline"}
            aria-pressed={escolha === opcao.valor}
            onClick={() => gravarTempoDoAviso(opcao.valor)}
          >
            {t(opcao.rotulo)}
          </Button>
        ))}
      </div>
    </Card>
  );
}
