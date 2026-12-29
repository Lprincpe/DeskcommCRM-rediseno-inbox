"use client";

/**
 * O "+" de venda no card do funil.
 *
 * Um botão pequeno ao lado do menu do card que abre "Registrar venda" sem abrir
 * o negócio. Guarda o próprio estado — o card é `memo` e arrastável, e um
 * estado a mais nele faria cada abertura re-renderizar a coluna. O clique NÃO
 * sobe para o card (que abriria o negócio) nem inicia arraste.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ComponentProps, type MouseEvent } from "react";

import { useT } from "@/hooks/i18n/useT";
import { chaveDoQuadro } from "@/hooks/kanban/useBoard";
import type { BoardData } from "@/lib/kanban/types";
import { camposDoFunil } from "@/lib/leads/campos-do-funil";
import { Plus } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

import { RegistrarVendaDialog } from "./RegistrarVendaDialog";
import { JanelaDeVenda } from "./VendasDoNegocio";

interface Props {
  leadId: string;
  titulo?: string | null;
  moeda?: string;
  className?: string;
  aoRegistrar?: () => void;
  testId?: string;
  /** Com o funil, a venda pede os dados obrigatórios que faltam no negócio. */
  pipelineId?: string;
  valores?: Record<string, unknown> | null;
}

/** Os campos do funil saem do quadro já carregado, sem pedido novo. */
function JanelaNoQuadro({ pipelineId, ...props }: ComponentProps<typeof RegistrarVendaDialog> & { pipelineId: string }) {
  const qc = useQueryClient();
  // Com `as` e não com genérico: a cerca de vocabulário lê `>…<` como texto de tela.
  const quadro = qc.getQueryData(chaveDoQuadro(pipelineId)) as BoardData | undefined;
  const settings = quadro?.pipeline?.settings ?? null;
  return <JanelaDeVenda {...props} pipelineId={pipelineId} campos={camposDoFunil(settings)} />;
}

export function BotaoRegistrarVenda({ leadId, titulo, moeda, className, aoRegistrar, testId = "card-registrar-venda", pipelineId, valores }: Props) {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const parar = (e: MouseEvent) => e.stopPropagation();

  return (
    <>
      <button
        type="button"
        data-testid={testId}
        title={t("Registrar venda")}
        aria-label={t("Registrar venda")}
        onMouseDown={parar}
        onClick={(e) => {
          e.stopPropagation();
          setAberto(true);
        }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md p-1 text-text-muted transition-colors hover:bg-surface-elevated hover:text-accent",
          className,
        )}
      >
        <Plus className="size-4" />
      </button>
      {aberto && (
        // O diálogo vive num portal; o `div` só segura a propagação do clique.
        <div onClick={parar} onMouseDown={parar}>
          {pipelineId ? (
            <JanelaNoQuadro
              pipelineId={pipelineId}
              valores={valores}
              open
              onOpenChange={setAberto}
              leadId={leadId}
              titulo={titulo}
              moeda={moeda}
              aoRegistrar={aoRegistrar}
            />
          ) : (
            <RegistrarVendaDialog
              open
              onOpenChange={setAberto}
              leadId={leadId}
              titulo={titulo}
              moeda={moeda}
              aoRegistrar={aoRegistrar}
            />
          )}
        </div>
      )}
    </>
  );
}
