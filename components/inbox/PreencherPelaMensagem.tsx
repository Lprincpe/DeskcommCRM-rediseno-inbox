"use client";

/**
 * Botão da ficha rápida: busca o que o cliente escreveu, mostra o que seria
 * preenchido e só devolve os valores depois de confirmado.
 */
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { lerDaMensagem, type CampoLegivel } from "@/lib/leads/ler-da-mensagem";

interface Props {
  conversationId: string;
  campos: CampoLegivel[];
  atuais: Record<string, unknown>;
  onAceitar: (valores: Record<string, string | number>) => void;
}

export function PreencherPelaMensagem({ conversationId, campos, atuais, onAceitar }: Props) {
  const t = useT();
  const [achados, setAchados] = useState<Record<string, string | number> | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [lendo, setLendo] = useState(false);

  async function ler() {
    setLendo(true);
    setAviso(null);
    try {
      const resposta = await apiClient.get<{
        data: Array<{ direction: string; body: string | null; sent_at: string | null }>;
      }>(`/api/v1/conversations/${conversationId}/messages?limit=50`);
      const textos = resposta.data
        .filter((m) => m.direction === "inbound" && m.body)
        .sort((a, b) => String(a.sent_at).localeCompare(String(b.sent_at)))
        .map((m) => m.body!);
      const novos = Object.fromEntries(
        Object.entries(lerDaMensagem(textos, campos)).filter(([k, v]) => String(atuais[k] ?? "") !== String(v)),
      );
      if (Object.keys(novos).length === 0) setAviso(t("Nada novo para preencher nas mensagens do cliente."));
      else setAchados(novos);
    } catch {
      setAviso(t("Não consegui ler as mensagens."));
    } finally {
      setLendo(false);
    }
  }

  const mostrar = (campo: CampoLegivel, v: unknown) => campo.options?.find((o) => o.value === v)?.label ?? String(v);

  return (
    <div className="py-1 text-xs">
      {achados ? (
        <div data-testid="preencher-previa" className="space-y-1 rounded-md border border-border p-2">
          <ul className="space-y-0.5">
            {campos
              .filter((c) => c.key in achados)
              .map((c) => (
                <li key={c.key}>
                  <span className="text-muted-foreground">{c.label}:</span> {mostrar(c, achados[c.key])}
                  {atuais[c.key] ? (
                    <span className="text-muted-foreground"> ({t("antes")}: {mostrar(c, atuais[c.key])})</span>
                  ) : null}
                </li>
              ))}
          </ul>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="h-11 lg:h-7"
              onClick={() => {
                onAceitar(achados);
                setAchados(null);
              }}
            >
              {t("Preencher")}
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-11 lg:h-7" onClick={() => setAchados(null)}>
              {t("Cancelar")}
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" className="min-h-11 text-accent underline lg:min-h-7" disabled={lendo} onClick={() => void ler()}>
          {t("Preencher a partir da mensagem")}
        </button>
      )}
      {aviso ? <p role="status" className="text-muted-foreground">{aviso}</p> : null}
    </div>
  );
}
