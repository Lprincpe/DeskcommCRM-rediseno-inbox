"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/hooks/i18n/useT";
import { useNotificationPermission } from "@/hooks/notifications/useNotificationPermission";
import { syncPushSubscription, type ResultadoDaInscricao } from "@/lib/notifications/push_client";
import {
  NOTIFY_UI_CATEGORIES,
  algumPushLigado,
  assinarPrefs,
  getPrefsSnapshot,
  getPrefsSnapshotDoServidor,
  gravarCanal,
  lerPrefs,
} from "@/lib/notifications/prefs";

const nadaMuda = () => () => {};
const noNavegador = () => true;
const noServidor = () => false;

/**
 * ESTE APARELHO RECEBE OU NÃO?
 *
 * Os interruptores da tabela mostram a PREFERÊNCIA, que podia aparecer ligada
 * num celular sem inscrição nenhuma (visto no iPhone). Este cartão responde pela
 * inscrição de verdade: pergunta ao navegador e grava no servidor.
 */
export function EsteAparelho() {
  const t = useT();
  const { permission, request } = useNotificationPermission();
  const prefs = useSyncExternalStore(assinarPrefs, getPrefsSnapshot, getPrefsSnapshotDoServidor);
  const montado = useSyncExternalStore(nadaMuda, noNavegador, noServidor);
  const [resultado, setResultado] = useState<ResultadoDaInscricao | null>(null);
  const [ativando, setAtivando] = useState(false);
  const algumLigado = algumPushLigado(prefs);
  const conferir = permission === "granted" && algumLigado;

  useEffect(() => {
    if (!conferir) return;
    let valido = true;
    void syncPushSubscription().then((r) => {
      if (valido) setResultado(r);
    });
    return () => {
      valido = false;
    };
  }, [conferir]);

  if (!montado) return null;

  async function ativar() {
    setAtivando(true);
    try {
      const jaPermitido = permission === "granted";
      // Primeiro a permissão, ainda dentro do toque: o iPhone exige.
      if (!jaPermitido && (await request()) !== "granted") return;
      if (!algumPushLigado(lerPrefs())) {
        for (const categoria of NOTIFY_UI_CATEGORIES) gravarCanal(categoria, "push", true);
      }
      // `refazer` só quando a permissão já existia: é a inscrição velha que
      // parou de entregar. Logo após pedir a permissão, `request` já inscreve.
      setResultado(await syncPushSubscription({ refazer: jaPermitido }));
    } finally {
      setAtivando(false);
    }
  }

  const semSuporte = permission === "unsupported";
  const bloqueado = permission === "denied";
  const atual = conferir ? resultado : null;
  const inscrito = atual?.situacao === "ativo";
  const conferindo = conferir && atual === null;

  let estado: string;
  if (semSuporte)
    estado = t("Este navegador não recebe avisos. No celular, instale o app na tela inicial e abra por ele.");
  else if (bloqueado)
    estado = t("Os avisos estão bloqueados neste aparelho. Libere nas configurações do navegador e recarregue.");
  else if (conferindo) estado = t("Conferindo…");
  else if (inscrito) estado = t("Este aparelho está inscrito e recebe avisos.");
  else if (atual?.situacao === "sem_rede" || atual?.situacao === "indisponivel")
    estado = t("Não deu para confirmar agora. Confira a internet e tente de novo.");
  else estado = t("Este aparelho NÃO está inscrito: os avisos não chegam com o site fechado.");

  return (
    <Card data-testid="este-aparelho" className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0 text-sm">
        <p className="font-medium">{t("Este aparelho")}</p>
        <p role="status" className="mt-1 text-muted-foreground">
          {estado}
        </p>
        {atual?.situacao === "recusado" && atual.motivo ? (
          <p className="mt-1 text-xs text-destructive">{atual.motivo}</p>
        ) : null}
        {semSuporte ? (
          <Link
            href="/app/settings/aplicativo"
            className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline"
          >
            {t("Receber no celular: instalar o app")}
          </Link>
        ) : null}
      </div>
      {semSuporte || bloqueado || conferindo ? null : (
        <Button
          variant={inscrito ? "outline" : "default"}
          className="h-11 lg:h-9"
          disabled={ativando}
          onClick={() => void ativar()}
        >
          {inscrito ? t("Ativar de novo") : t("Ativar avisos neste aparelho")}
        </Button>
      )}
    </Card>
  );
}
