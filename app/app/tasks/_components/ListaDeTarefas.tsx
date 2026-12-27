"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/auth/AuthProvider";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useT } from "@/hooks/i18n/useT";
import { useLinhasEmPartes } from "@/hooks/useEmPartes";
import { useAssignableMembers } from "@/hooks/inbox/useAssignableMembers";
import { juntarRepetidas, prazoNoDia } from "@/lib/tarefas/repetidas";
import type { Sector } from "@/hooks/team/useSectors";
import { COR_DA_PRIORIDADE, ESTILO_DA_URGENCIA } from "./estilo-da-prioridade";
import { SeloDeSetor } from "./SeloDeSetor";
import {
  agrupaPorPrazo,
  calcularUrgenciaDoPrazo,
  estaEncerrada,
  type FaixaDePrazo,
  type PrioridadeDaTarefa,
  type Tarefa,
} from "@/lib/tarefas/tipos";
import { CalendarBlank, CaretRight, ChatCircle, Check, Kanban, PencilSimple, Trash, UserCircle } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

const SEM_SETOR: ReadonlyMap<string, Sector> = new Map();

interface Props {
  tarefas: Tarefa[];
  podeEditar: boolean;
  aoAlternarConcluida: (tarefa: Tarefa) => Promise<unknown>;
  aoEditar: (tarefa: Tarefa) => void;
  aoApagar: (tarefa: Tarefa) => Promise<unknown>;
  /**
   * Mostrar de qual negócio é cada tarefa, com o atalho para ele. A tela de
   * Tarefas mostra; o dossiê não — lá dentro todas são do mesmo negócio, e
   * repetir o nome dele em cada linha só tomaria espaço.
   */
  mostrarNegocio?: boolean;
  /**
   * Os setores por id, para dar NOME ao que o servidor decidiu (#4883): a
   * tarefa chega com `setor: { id, origem }`, e é aqui que o id vira chip.
   * Quem monta é a tela de Tarefas, que já busca setores e equipe — e só com o
   * módulo opcional ligado (doc 213). Ausente = sem chip: a lista do painel do
   * inbox e a do dossiê não pedem setores a ninguém.
   */
  setores?: ReadonlyMap<string, Sector>;
  /** A tela de Tarefas separa por prazo em abas; o dossiê e o inbox não. */
  comAbas?: boolean;
  aoReprogramar?: (mudancas: { id: string; due_date: string }[]) => Promise<unknown>;
  /** Com ele a tela ganha "Selecionar" e o apagar por grupo. */
  aoApagarVarias?: (ids: string[]) => Promise<unknown>;
}

type AbaDePrazo = "hoje" | "atrasadas" | "proximas" | "sem_prazo";

const ABA_DA_FAIXA: Partial<Record<FaixaDePrazo, AbaDePrazo>> = {
  hoje: "hoje",
  atrasada: "atrasadas",
  esta_semana: "proximas",
  mais_tarde: "proximas",
  sem_prazo: "sem_prazo",
};

function Linha({
  tarefa,
  podeEditar,
  aoAlternarConcluida,
  aoEditar,
  aoApagar,
  mostrarNegocio,
  nomeDoResponsavel,
  setores,
  aoReprogramar,
  marcada,
  aoMarcar,
}: {
  tarefa: Tarefa;
  aoReprogramar?: (mudancas: { id: string; due_date: string }[]) => Promise<unknown>;
  /** Presente só no modo de seleção. */
  marcada?: boolean;
  aoMarcar?: () => void;
  podeEditar: boolean;
  aoAlternarConcluida: (t: Tarefa) => Promise<unknown>;
  aoEditar: (t: Tarefa) => void;
  aoApagar: (t: Tarefa) => Promise<unknown>;
  mostrarNegocio: boolean;
  /** Já resolvido por quem monta a lista; `null` = sem responsável conhecido. */
  nomeDoResponsavel: string | null;
  setores: ReadonlyMap<string, Sector>;
}) {
  const t = useT();
  const tag = useTagDeIdioma();
  const [ocupada, setOcupada] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [mudandoPrazo, setMudandoPrazo] = useState(false);

  const encerrada = estaEncerrada(tarefa);
  const urgencia = calcularUrgenciaDoPrazo(tarefa);
  const estiloUrgencia = ESTILO_DA_URGENCIA[urgencia];

  const rotuloDaPrioridade: Record<PrioridadeDaTarefa, string> = {
    low: t("Baixa"),
    medium: t("Média"),
    high: t("Alta"),
    urgent: t("Urgente"),
  };

  async function comBloqueio(acao: () => Promise<unknown>) {
    setOcupada(true);
    try {
      await acao();
    } finally {
      setOcupada(false);
    }
  }

  return (
    <div>
    <div
      className={cn(
        "group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/40",
        encerrada && "opacity-60",
      )}
    >
      {aoMarcar ? (
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-primary pointer-coarse:size-6"
          aria-label={`${t("Selecionar a tarefa")}: ${tarefa.title}`}
          checked={marcada ?? false}
          onChange={aoMarcar}
        />
      ) : null}
      <button
        type="button"
        role="checkbox"
        hidden={!!aoMarcar}
        aria-checked={encerrada}
        aria-label={encerrada ? t("Reabrir a tarefa") : t("Marcar como concluída")}
        disabled={ocupada || !podeEditar}
        onClick={() => comBloqueio(() => aoAlternarConcluida(tarefa))}
        className={cn(
          // O `before` estende a área de toque a 44px sem crescer o desenho de 16px.
          "relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors pointer-coarse:before:absolute pointer-coarse:before:-inset-3.5 pointer-coarse:before:content-['']",
          encerrada
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 hover:border-primary",
        )}
      >
        {encerrada ? <Check size={12} weight="bold" aria-hidden /> : null}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm font-medium",
            encerrada && "text-muted-foreground line-through",
          )}
        >
          {tarefa.title}
        </p>
        {tarefa.description ? (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{tarefa.description}</p>
        ) : null}

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-medium",
              COR_DA_PRIORIDADE[tarefa.priority],
            )}
          >
            {rotuloDaPrioridade[tarefa.priority]}
          </span>
          {/* A ROTINA (#4595): a série e cada ocorrência que ela gerou levam o
              mesmo selo, e é por ele que se vê que são a mesma rotina sem abrir
              uma por uma. A próxima herda `recurrence_source_id`, e a série é a
              linha que carrega a regra — as duas condições são o mesmo "faz
              parte de uma rotina", e por isso o mesmo selo. */}
          {tarefa.recurrence || tarefa.recurrence_source_id ? (
            <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">
              {t("Rotina")}
            </span>
          ) : null}
          <span
            className={cn(
              "flex items-center gap-1",
              estiloUrgencia.textoPrazo,
            )}
          >
            {estiloUrgencia.icone ? (
              <span aria-hidden>{estiloUrgencia.icone}</span>
            ) : null}
            {tarefa.due_date
              ? new Date(tarefa.due_date).toLocaleString(tag, {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : t("Sem prazo")}
          </span>
          {nomeDoResponsavel ? (
            <span className="flex items-center gap-1 text-muted-foreground">
              <UserCircle size={12} aria-hidden />
              {nomeDoResponsavel}
            </span>
          ) : null}
          <SeloDeSetor setor={tarefa.setor} setores={setores} />
          {tarefa.contato ? (
            <Link
              href={`/app/contacts/${tarefa.contato.id}`}
              className="flex min-w-0 max-w-[16rem] items-center gap-1 font-medium text-foreground hover:underline"
              title={tarefa.contato.nome}
            >
              <ChatCircle size={12} aria-hidden className="shrink-0" />
              <span className="truncate">{tarefa.contato.nome}</span>
            </Link>
          ) : null}
          {mostrarNegocio && tarefa.lead ? (
            <Link
              href={`/app/leads/${tarefa.lead.id}`}
              className="flex min-w-0 max-w-[16rem] items-center gap-1 text-muted-foreground hover:text-foreground hover:underline"
              title={tarefa.lead.title}
            >
              <Kanban size={12} aria-hidden className="shrink-0" />
              <span className="truncate">{tarefa.lead.title}</span>
            </Link>
          ) : null}
        </div>
      </div>

      {podeEditar && !aoMarcar ? (
        // Escondidas até o hover SÓ onde existe hover: no toque elas ficavam
        // invisíveis. Mesma regra de `components/kanban/KanbanCardActions.tsx`.
        <div className="flex shrink-0 items-center gap-1 transition-opacity focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="md:h-7 md:w-7"
            aria-label={t("Editar a tarefa")}
            onClick={() => aoEditar(tarefa)}
          >
            <PencilSimple size={14} aria-hidden />
          </Button>
          {aoReprogramar && !encerrada ? (
            <Button
              variant="ghost"
              size="icon"
              className="md:h-7 md:w-7"
              aria-label={t("Reprogramar a tarefa")}
              aria-expanded={mudandoPrazo}
              onClick={() => setMudandoPrazo((v) => !v)}
            >
              <CalendarBlank size={14} aria-hidden />
            </Button>
          ) : null}
          {/*
            Confirmação em DOIS TOQUES no lugar de `confirm()`, que era o do
            original: `window.confirm` é bloqueado em iframe, ignora o tema e
            não passa por `t()` — o texto sai no idioma do navegador, não no da
            organização.
          */}
          {confirmando ? (
            <Button
              variant="destructive"
              size="sm"
              className="px-2 text-[11px] md:h-7"
              disabled={ocupada}
              onClick={() => comBloqueio(() => aoApagar(tarefa))}
            >
              {t("Confirmar")}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="md:h-7 md:w-7"
              aria-label={t("Apagar a tarefa")}
              onClick={() => setConfirmando(true)}
              onBlur={() => setConfirmando(false)}
            >
              <Trash size={14} aria-hidden />
            </Button>
          )}
        </div>
      ) : null}
    </div>
    {mudandoPrazo && aoReprogramar ? (
      <AcoesEmMassa
        tarefas={[tarefa]}
        aoReprogramar={aoReprogramar}
        jaEscolhendoDia
        aoFechar={() => setMudandoPrazo(false)}
      />
    ) : null}
    </div>
  );
}

/**
 * Reprogramar e apagar várias de uma vez (um grupo, as marcadas ou uma só).
 * Os dois pedem um segundo passo: escolher o dia, ou confirmar.
 */
function AcoesEmMassa({
  tarefas,
  aoReprogramar,
  aoApagarVarias,
  jaEscolhendoDia = false,
  aoFechar,
}: {
  tarefas: Tarefa[];
  aoReprogramar?: (mudancas: { id: string; due_date: string }[]) => Promise<unknown>;
  aoApagarVarias?: (ids: string[]) => Promise<unknown>;
  jaEscolhendoDia?: boolean;
  aoFechar?: () => void;
}) {
  const t = useT();
  const [passo, setPasso] = useState<"nada" | "dia" | "apagar">(jaEscolhendoDia ? "dia" : "nada");
  const [dia, setDia] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const vazio = tarefas.length === 0;

  function voltar() {
    setPasso("nada");
    aoFechar?.();
  }

  async function executar(acao: () => Promise<unknown>, falhou: string) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      voltar();
    } catch (e) {
      setErro(e instanceof Error ? t(e.message) : falhou);
    } finally {
      setOcupado(false);
    }
  }

  const botao = "h-11 lg:h-8";
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
      {passo === "dia" && aoReprogramar ? (
        <>
          <Input
            type="date"
            aria-label={t("Novo prazo")}
            className="h-11 w-auto lg:h-8"
            value={dia}
            onChange={(e) => setDia(e.target.value)}
          />
          <Button
            type="button"
            size="sm"
            className={botao}
            disabled={!dia || ocupado || vazio}
            onClick={() =>
              void executar(
                () =>
                  aoReprogramar(
                    tarefas.map((tarefa) => ({ id: tarefa.id, due_date: prazoNoDia(tarefa.due_date, dia) })),
                  ),
                t("Não foi possível salvar a tarefa."),
              )
            }
          >
            {t("Confirmar")} ({tarefas.length})
          </Button>
          <Button type="button" variant="ghost" size="sm" className={botao} disabled={ocupado} onClick={voltar}>
            {t("Cancelar")}
          </Button>
        </>
      ) : passo === "apagar" && aoApagarVarias ? (
        <>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className={botao}
            disabled={ocupado || vazio}
            onClick={() =>
              void executar(
                () => aoApagarVarias(tarefas.map((tarefa) => tarefa.id)),
                t("Não foi possível apagar a tarefa."),
              )
            }
          >
            {t("Confirmar apagar")} ({tarefas.length})
          </Button>
          <Button type="button" variant="ghost" size="sm" className={botao} disabled={ocupado} onClick={voltar}>
            {t("Cancelar")}
          </Button>
        </>
      ) : (
        <>
          {aoReprogramar ? (
            <Button type="button" variant="outline" size="sm" className={botao} disabled={vazio} onClick={() => setPasso("dia")}>
              {t("Reprogramar")} ({tarefas.length})
            </Button>
          ) : null}
          {aoApagarVarias ? (
            <Button type="button" variant="outline" size="sm" className={botao} disabled={vazio} onClick={() => setPasso("apagar")}>
              {t("Apagar")} ({tarefas.length})
            </Button>
          ) : null}
        </>
      )}
      {erro ? <p className="text-xs text-destructive">{erro}</p> : null}
    </div>
  );
}

export function ListaDeTarefas({
  tarefas,
  podeEditar,
  aoAlternarConcluida,
  aoEditar,
  aoApagar,
  mostrarNegocio = true,
  setores = SEM_SETOR,
  comAbas = false,
  aoReprogramar,
  aoApagarVarias,
}: Props) {
  const t = useT();
  const usuario = useUser();
  const todos = agrupaPorPrazo(tarefas);
  const [escolhida, setEscolhida] = useState<AbaDePrazo | null>(null);
  const total = (aba: AbaDePrazo) =>
    todos.reduce((soma, g) => soma + (ABA_DA_FAIXA[g.faixa] === aba ? g.tarefas.length : 0), 0);
  // Abre em Hoje; sem nada para hoje, na primeira que tiver o que fazer.
  const aba =
    escolhida ??
    (["hoje", "atrasadas", "proximas", "sem_prazo"] as const).find((a) => total(a) > 0) ??
    "hoje";
  // Só encerradas na lista: não há prazo a separar.
  const usaAbas = comAbas && todos.some((g) => ABA_DA_FAIXA[g.faixa]);
  const grupos = usaAbas ? todos.filter((g) => ABA_DA_FAIXA[g.faixa] === aba) : todos;
  // Seleção: só vale o que está na aba à vista.
  const [selecionando, setSelecionando] = useState(false);
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const daAba = grupos.filter((g) => g.faixa !== "encerrada").flatMap((g) => g.tarefas);
  const escolhidas = daAba.filter((tarefa) => marcadas.has(tarefa.id));
  const podeSelecionar = comAbas && podeEditar && !!(aoApagarVarias || aoReprogramar);
  const emSelecao = podeSelecionar && selecionando;
  function marcar(ids: string[], sim: boolean) {
    setMarcadas((antes) => {
      const depois = new Set(antes);
      for (const id of ids) {
        if (sim) depois.add(id);
        else depois.delete(id);
      }
      return depois;
    });
  }
  function sairDaSelecao() {
    setSelecionando(false);
    setMarcadas(new Set());
  }
  // Centenas de linhas de uma vez travavam a tela ao abrir.
  const limite = useLinhasEmPartes(tarefas.length, 30);
  const gruposNaTela = grupos.flatMap((grupo, i) => {
    const antes = grupos.slice(0, i).reduce((soma, g) => soma + g.tarefas.length, 0);
    const linhas = grupo.tarefas.slice(0, Math.max(0, limite - antes));
    return linhas.length > 0 ? [{ faixa: grupo.faixa, tarefas: linhas }] : [];
  });
  // Os nomes vêm da lista de responsáveis, que é `agent`+ na rota: para quem só
  // lê, a consulta nem sai e a linha fica sem o nome — nunca com um id cru.
  const membros = useAssignableMembers(podeEditar);
  const nomes = new Map((membros.data ?? []).map((m) => [m.user_id, m.full_name]));


  function nomeDoResponsavel(tarefa: Tarefa): string | null {
    if (!tarefa.assigned_to) return null;
    if (tarefa.assigned_to === usuario.id) return t("Eu");
    return nomes.get(tarefa.assigned_to) ?? null;
  }

  const rotuloDaFaixa: Record<FaixaDePrazo, string> = {
    atrasada: t("Atrasadas"),
    hoje: t("Hoje"),
    esta_semana: t("Esta semana"),
    mais_tarde: t("Mais tarde"),
    sem_prazo: t("Sem prazo"),
    encerrada: t("Encerradas"),
  };

  if (todos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm font-medium">{t("Nenhuma tarefa por aqui")}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("Enquanto isto estiver vazio, o que foi combinado vive só na memória de alguém.")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {usaAbas ? (
        <div role="tablist" aria-label={t("Prazo")} className="flex flex-wrap gap-2">
          {(
            [
              ["hoje", t("Hoje")],
              ["atrasadas", t("Atrasadas")],
              ["proximas", t("Próximas")],
              ["sem_prazo", t("Sem prazo")],
            ] as const
          ).map(([id, rotulo]) => (
            <Button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              variant={aba === id ? "default" : "outline"}
              size="sm"
              className="h-11 lg:h-8"
              onClick={() => setEscolhida(id)}
            >
              {rotulo} {total(id)}
            </Button>
          ))}
        </div>
      ) : null}
      {podeSelecionar && daAba.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" data-testid="tarefas-selecao">
          {emSelecao ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 lg:h-8"
                onClick={() => marcar(daAba.map((x) => x.id), escolhidas.length < daAba.length)}
              >
                {escolhidas.length < daAba.length ? t("Marcar todas") : t("Desmarcar todas")}
              </Button>
              <AcoesEmMassa
                tarefas={escolhidas}
                aoReprogramar={aoReprogramar}
                aoApagarVarias={aoApagarVarias}
              />
              <Button type="button" variant="ghost" size="sm" className="h-11 lg:h-8" onClick={sairDaSelecao}>
                {t("Sair da seleção")}
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" size="sm" className="h-11 lg:h-8" onClick={() => setSelecionando(true)}>
              {t("Selecionar")}
            </Button>
          )}
        </div>
      ) : null}
      {usaAbas && grupos.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {t("Nenhuma tarefa por aqui")}
        </p>
      ) : null}
      {gruposNaTela.map((grupo) => (
        <section key={grupo.faixa}>
          <h2
            className={cn(
              "mb-1 px-3 text-xs font-semibold uppercase tracking-wider",
              grupo.faixa === "atrasada" ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {rotuloDaFaixa[grupo.faixa]}
          </h2>
          <div className="rounded-xl border bg-card py-1">
            {juntarRepetidas(grupo.tarefas).map((bloco) => {
              const linhas = bloco.tarefas.map((tarefa) => (
                <Linha
                  key={tarefa.id}
                  tarefa={tarefa}
                  podeEditar={podeEditar}
                  aoAlternarConcluida={aoAlternarConcluida}
                  aoEditar={aoEditar}
                  aoApagar={aoApagar}
                  mostrarNegocio={mostrarNegocio}
                  nomeDoResponsavel={nomeDoResponsavel(tarefa)}
                  setores={setores}
                  aoReprogramar={aoReprogramar}
                  marcada={marcadas.has(tarefa.id)}
                  aoMarcar={
                    emSelecao && grupo.faixa !== "encerrada"
                      ? () => marcar([tarefa.id], !marcadas.has(tarefa.id))
                      : undefined
                  }
                />
              ));
              if (bloco.tarefas.length < 2) return linhas;
              return (
                <details key={bloco.chave} className="group/bloco" data-testid="tarefas-repetidas">
                  <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-medium hover:bg-muted/40">
                    <CaretRight size={14} aria-hidden className="shrink-0 text-muted-foreground transition-transform group-open/bloco:rotate-90" />
                    {emSelecao && grupo.faixa !== "encerrada" ? (
                      <input
                        type="checkbox"
                        className="size-4 shrink-0 accent-primary pointer-coarse:size-6"
                        aria-label={`${t("Selecionar o grupo")}: ${bloco.titulo}`}
                        checked={bloco.tarefas.every((x) => marcadas.has(x.id))}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => marcar(bloco.tarefas.map((x) => x.id), e.target.checked)}
                      />
                    ) : null}
                    <span className="min-w-0 flex-1 truncate first-letter:uppercase">{bloco.titulo}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {bloco.tarefas.length}
                    </span>
                  </summary>
                  <div className="border-t pl-4">
                    {podeEditar && !emSelecao && (aoReprogramar || aoApagarVarias) && grupo.faixa !== "encerrada" ? (
                      <AcoesEmMassa
                        tarefas={bloco.tarefas}
                        aoReprogramar={aoReprogramar}
                        aoApagarVarias={aoApagarVarias}
                      />
                    ) : null}
                    {linhas}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
