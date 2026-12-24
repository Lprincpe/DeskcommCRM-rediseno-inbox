"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { atualizarExclusaoDeTarefas } from "@/app/actions/settings/atualizarInterfaceDaEmpresa";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/hooks/i18n/useT";
import { irAoDesafioDeMfa } from "@/lib/auth/ir-ao-desafio-de-mfa";
import { lerInterface } from "@/lib/navigation/interface";

/** Quem apaga várias tarefas de uma vez: gerente e administrador sempre; o atendente, se ligado aqui. */
export function TarefasDaEmpresaForm({ initial }: { initial: unknown }) {
  const t = useT();
  const [ligado, setLigado] = useState(() => lerInterface(initial).settings.asesorEliminaVarias === true);
  const [isPending, startTransition] = useTransition();

  function salvar() {
    startTransition(async () => {
      const resultado = await atualizarExclusaoDeTarefas(ligado);
      if (resultado.ok) {
        toast.success(t("Permissão das tarefas salva."));
        return;
      }
      if (resultado.error === "mfa_required") return irAoDesafioDeMfa();
      toast.error(t("Não foi possível salvar a permissão das tarefas."));
    });
  }

  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-sm font-medium">{t("Tarefas")}</h2>
      <p className="text-xs text-muted-foreground">
        {t("Gerente e administrador sempre podem apagar várias tarefas de uma vez.")}
      </p>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={ligado} onChange={(e) => setLigado(e.target.checked)} />
        {t("O atendente também pode apagar várias tarefas de uma vez")}
      </label>
      <Button type="button" size="sm" disabled={isPending} onClick={salvar}>
        {t("Salvar permissão das tarefas")}
      </Button>
    </Card>
  );
}
