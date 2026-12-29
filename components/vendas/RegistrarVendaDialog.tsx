"use client";

/**
 * "Registrar venda" — valor, data, tags e observação.
 *
 * Abre do botão "+" do card do funil e da seção "Vendas" do negócio (no funil e
 * no Inbox). A venda conta no painel de vendas em qualquer etapa do card, e o
 * mesmo negócio aceita várias (recompra). A data vem preenchida com HOJE, no
 * calendário do aparelho, e pode ser trocada para registrar uma venda antiga.
 *
 * As tags são digitadas separadas por vírgula e normalizadas pelo servidor (a
 * mesma régua das tags do contato): o que a prévia mostra é o que o filtro do
 * painel vai casar.
 */
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CustomFieldsEditor } from "@/components/contacts/CustomFieldsEditor";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/hooks/i18n/useT";
import { useRegistrarVenda } from "@/hooks/vendas/useVendasRegistradas";
import { normalizarTags } from "@/lib/contacts/tag-normalizada";
import { parseReaisToCents } from "@/lib/money";
import { camposVisiveis } from "@/lib/schemas/mostrar-quando";
import type { CustomFieldDef } from "@/lib/schemas/settings";

/** "Atacado, recompra ,  VIP" → as tags como o servidor vai gravar. */
export function tagsDoTexto(texto: string): string[] {
  return normalizarTags(texto.split(","));
}

function vazio(valor: unknown): boolean {
  return valor === undefined || valor === null || valor === "" || (Array.isArray(valor) && valor.length === 0);
}

/** Hoje no calendário do aparelho, em AAAA-MM-DD. */
export function hojeNoAparelho(agora: Date = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
  /** O nome do negócio, só para o título dizer de quem é a venda. */
  titulo?: string | null;
  moeda?: string;
  /** Depois de gravar — para quem mostra o valor fora do TanStack Query (o Inbox). */
  aoRegistrar?: () => void;
  /**
   * Os campos do funil e o que o negócio já tem. Os que a empresa marcou como
   * obrigatórios ao ganhar e estão vazios são pedidos aqui, antes de registrar.
   */
  campos?: CustomFieldDef[];
  valores?: Record<string, unknown> | null;
  /** Grava no negócio o que foi preenchido aqui. */
  gravarDados?: (custom_fields: Record<string, unknown>) => Promise<unknown>;
}

export function RegistrarVendaDialog({ open, onOpenChange, leadId, titulo, moeda = "BRL", aoRegistrar, campos, valores, gravarDados }: Props) {
  const t = useT();
  const registrar = useRegistrarVenda();
  const [valor, setValor] = useState("");
  // Hoje, lido quando a JANELA nasce: quem a usa monta este componente só
  // depois do clique (nunca na primeira renderização da página), então não há
  // HTML do servidor para discordar.
  const [data, setData] = useState(() => hojeNoAparelho());
  const [tags, setTags] = useState("");
  const [observacao, setObservacao] = useState("");
  const [preenchidos, setPreenchidos] = useState<Record<string, unknown>>({});

  const juntos = { ...(valores ?? {}), ...preenchidos };
  const pendentes = camposVisiveis(campos ?? [], juntos).filter(
    (c) =>
      (c.escopo ?? "negocio") === "negocio" &&
      c.obrigatorio_em?.ao_ganhar &&
      c.type !== "file" &&
      vazio(valores?.[c.key]),
  );
  const faltaPreencher = pendentes.some((c) => vazio(preenchidos[c.key]));

  // Reaberta sem desmontar: começa de novo, com a data de hoje.
  function aoMudarAberto(proximo: boolean) {
    if (proximo) {
      setValor("");
      setData(hojeNoAparelho());
      setTags("");
      setObservacao("");
      setPreenchidos({});
    }
    onOpenChange(proximo);
  }

  const valorCents = parseReaisToCents(valor, moeda);
  const valido = valorCents !== null && valorCents > 0 && data !== "" && !faltaPreencher;

  // Trava de verdade contra dois cliques no mesmo instante: `isPending` só muda
  // no próximo render, e o segundo clique ainda lê o valor velho.
  const enviando = useRef(false);

  async function salvar() {
    if (!valido || registrar.isPending || enviando.current) return;
    enviando.current = true;
    try {
      // Os dados primeiro: se não gravarem, a venda não entra pela metade.
      if (pendentes.length > 0) {
        await gravarDados?.(Object.fromEntries(pendentes.map((c) => [c.key, preenchidos[c.key]])));
      }
      await registrar.mutateAsync({
        lead_id: leadId,
        valor_cents: valorCents,
        data,
        tags: tagsDoTexto(tags),
        ...(observacao.trim() ? { observacao: observacao.trim() } : {}),
      });
      toast.success(t("Venda registrada."));
      aoRegistrar?.();
      onOpenChange(false);
    } catch {
      // o erro já virou toast em `useRegistrarVenda`
    } finally {
      enviando.current = false;
    }
  }

  const previa = tagsDoTexto(tags);

  return (
    <Dialog open={open} onOpenChange={aoMudarAberto}>
      <DialogContent data-testid="registrar-venda">
        <DialogHeader>
          <DialogTitle>{t("Registrar venda")}</DialogTitle>
          <DialogDescription>
            {titulo ? `${titulo} — ` : ""}
            {t("A venda entra no painel de vendas na hora, em qualquer etapa do card.")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[60dvh] flex-col gap-3 overflow-y-auto px-0.5">
          {pendentes.length > 0 && (
            <fieldset className="flex flex-col gap-1.5" data-testid="dados-da-venda">
              <legend className="mb-1.5 text-sm font-medium">{t("Campos obrigatórios")}</legend>
              <CustomFieldsEditor
                mode="lead"
                leadId={leadId}
                fields={pendentes}
                value={juntos}
                onChange={setPreenchidos}
              />
            </fieldset>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="valor-da-venda">{t("Valor")}</Label>
            <Input
              id="valor-da-venda"
              inputMode="decimal"
              placeholder="180,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="data-da-venda">{t("Data da venda")}</Label>
            <Input id="data-da-venda" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tags-da-venda">{t("Tags (separe por vírgula)")}</Label>
            <Input
              id="tags-da-venda"
              placeholder={t("atacado, recompra")}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
            {previa.length > 0 && (
              <div className="flex flex-wrap gap-1" data-testid="previa-das-tags">
                {previa.map((tag) => (
                  <span key={tag} className="rounded-full bg-surface-elevated px-2 py-0.5 text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="observacao-da-venda">{t("Observação (opcional)")}</Label>
            <Input
              id="observacao-da-venda"
              maxLength={500}
              placeholder={t("O que foi vendido")}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={registrar.isPending}>
            {t("Cancelar")}
          </Button>
          <Button onClick={salvar} disabled={!valido || registrar.isPending} data-testid="salvar-venda">
            {registrar.isPending ? t("Salvando...") : t("Registrar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
