"use client";

import { useCallback } from "react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";

import { Switch } from "@/components/ui/switch";
import { useT } from "@/hooks/i18n/useT";
import { ROTULO_DO_MODULO, type ModuloDaLateral } from "@/lib/inbox/modulos-da-lateral";
import { DragHandle } from "@/lib/ui/icons";

interface Props {
  oferecidos: ModuloDaLateral[];
  onMover: (de: number, para: number) => void;
  onAlternar: (id: string, visivel: boolean) => void;
}

export function ListaDosModulos({ oferecidos, onMover, onAlternar }: Props) {
  const t = useT();
  const aoSoltar = useCallback((resultado: DropResult) => {
    if (!resultado.destination) return;
    if (resultado.source.index === resultado.destination.index) return;
    onMover(resultado.source.index, resultado.destination.index);
  }, [onMover]);

  return (
    <DragDropContext onDragEnd={aoSoltar}>
      <Droppable droppableId="modulos-da-lateral">
        {(provido) => (
          <ul ref={provido.innerRef} {...provido.droppableProps} className="space-y-1.5">
            {oferecidos.map((modulo, indice) => (
              <Draggable key={modulo.id} draggableId={modulo.id} index={indice}>
                {(arrastavel) => (
                  <li
                    ref={arrastavel.innerRef}
                    {...arrastavel.draggableProps}
                    data-testid={`modulo-${modulo.id}`}
                    className="flex items-center gap-2 rounded-md border border-border bg-background p-2"
                  >
                    <span
                      {...arrastavel.dragHandleProps}
                      aria-label={t("Arrastar para reordenar")}
                      className="shrink-0 cursor-grab text-muted-foreground"
                    >
                      <DragHandle size={14} aria-hidden />
                    </span>
                    <span className="flex-1 text-sm">{t(ROTULO_DO_MODULO[modulo.id])}</span>
                    {/* Os botões existem para quem não arrasta: teclado,
                        leitor de tela e ponteiro impreciso. Desabilitados
                        nas pontas, para o gesto não parecer possível. */}
                    <button
                      type="button"
                      aria-label={`${t("Mover para cima")} · ${t(ROTULO_DO_MODULO[modulo.id])}`}
                      disabled={indice === 0}
                      onClick={() => onMover(indice, indice - 1)}
                      className="h-6 w-6 rounded-md text-xs text-muted-foreground hover:bg-surface disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`${t("Mover para baixo")} · ${t(ROTULO_DO_MODULO[modulo.id])}`}
                      disabled={indice === oferecidos.length - 1}
                      onClick={() => onMover(indice, indice + 1)}
                      className="h-6 w-6 rounded-md text-xs text-muted-foreground hover:bg-surface disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <Switch
                      checked={modulo.visivel}
                      onCheckedChange={(visivel) => onAlternar(modulo.id, visivel)}
                      aria-label={`${t("Mostrar módulo")} · ${t(ROTULO_DO_MODULO[modulo.id])}`}
                    />
                  </li>
                )}
              </Draggable>
            ))}
            {provido.placeholder}
          </ul>
        )}
      </Droppable>
    </DragDropContext>
  );
}
