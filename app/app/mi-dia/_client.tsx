"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAgendamentos } from "@/hooks/agenda/useAgendamentos";
import { useUser } from "@/hooks/auth/AuthProvider";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { nomeDoContato } from "@/lib/contacts/rotulo-do-contato";
import {
  diasSemContato,
  fimDoDia,
  porCair,
  quemRespondeu,
  tarefasDeHoje,
  type ConversaDoDia,
  type TarefaDoDia,
} from "@/lib/mi-dia/listas";
import { juntarRepetidas, prazoNoDia } from "@/lib/tarefas/repetidas";

/** As conversas da pessoa, em aberto: a base de "respondieron" e de "por caer". */
function useMinhasConversas() {
  return useQuery({
    queryKey: ["mi-dia", "conversas"],
    queryFn: async () => {
      const r = await apiClient.get<{ data: ConversaDoDia[] }>(
        "/api/v1/conversations?assigned_to=me&status=open,pending,claimed&limit=50",
      );
      return r.data;
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

/** Quantas da fila aparecem aqui; o resto fica no Inbox. */
const FILA_NO_MI_DIA = 5;

/** A fila: sem dono e esperando uma pessoa, quem espera há mais tempo primeiro. */
function useFila(comandos: string) {
  return useQuery({
    queryKey: ["mi-dia", "fila", comandos],
    queryFn: async () => {
      const [lista, contagem] = await Promise.all([
        apiClient.get<{ data: ConversaDoDia[] }>(
          `/api/v1/conversations?comando=${comandos}&ordem_fila=espera&limit=${FILA_NO_MI_DIA}`,
        ),
        apiClient.get<{ data: { fila: number } }>("/api/v1/conversations/counts?somente=fila"),
      ]);
      return { conversas: lista.data, total: contagem.data.fila };
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

function useMinhasTarefas() {
  return useQuery({
    queryKey: ["mi-dia", "tarefas"],
    queryFn: async () => {
      const res = await fetch("/api/v1/tasks?assigned_to=me&aberto=true");
      if (!res.ok) throw new Error("tarefas");
      const json = (await res.json()) as { data: { tasks: TarefaDoDia[] } };
      return json.data.tasks;
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

/** Quantas linhas cada bloco mostra antes do "ver os demais". */
const LINHAS = 5;

const nomeDe = (c: ConversaDoDia) =>
  nomeDoContato({ name: c.contacts?.name, display_name: c.contacts?.display_name });
const esperaDesde = (c: ConversaDoDia) => Date.parse(c.awaiting_since ?? c.last_message_at ?? "") || Date.now();
const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => Array.from(p)[0] ?? "")
    .join("")
    .toUpperCase();

function Bloco({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`mi-dia-${id}`} data-testid={`mi-dia-${id}`} className="flex min-w-0 flex-col gap-2">
      <h2 id={`mi-dia-${id}`} className="text-base font-semibold">
        {titulo}
      </h2>
      <div className="divide-y divide-border rounded-[14px] border border-border bg-surface px-4">{children}</div>
    </section>
  );
}

const LINHA = "flex min-h-14 items-center gap-3 py-2";
const APAGADO = "text-sm text-muted-foreground";
const ELO = "flex min-h-11 items-center text-sm font-semibold text-accent";
const Subtitulo = ({ children }: { children: React.ReactNode }) => (
  <p className="py-2 text-xs font-semibold text-muted-foreground">{children}</p>
);

export function MiDiaClient({ comandosFila }: { comandosFila: string }) {
  const t = useT();
  const usuario = useUser();
  const cliente = useQueryClient();
  const tareas = useMinhasTarefas();
  const conversas = useMinhasConversas();
  const fila = useFila(comandosFila);
  const agora = useMemo(() => new Date(), [tareas.dataUpdatedAt, conversas.dataUpdatedAt, fila.dataUpdatedAt]);
  const inicioDeHoje = new Date(agora).setHours(0, 0, 0, 0);
  const citas = useAgendamentos({
    de: new Date(inicioDeHoje).toISOString(),
    ate: fimDoDia(agora).toISOString(),
    owner_user_id: usuario.id,
  });
  const citasDeHoje = (citas.data ?? []).filter((c) => c.origem === "ui" && c.situacao !== "cancelled");

  const hoy = tarefasDeHoje(tareas.data ?? [], agora);
  const vencida = (x: TarefaDoDia) => Date.parse(x.due_date!) < inicioDeHoje;
  const atrasadas = hoy.filter(vencida);
  const deHoje = hoy.filter((x) => !vencida(x));
  const respondieron = quemRespondeu(conversas.data ?? []);
  const caer = porCair(conversas.data ?? [], agora);

  // Quem espera resposta: as minhas não lidas e a fila, a mais antiga primeiro.
  const esperando = [...respondieron, ...(fila.data?.conversas ?? [])].sort((a, b) => esperaDesde(a) - esperaDesde(b));
  const totalEsperando = respondieron.length + (fila.data?.total ?? 0);
  const haQuanto = (instante: number) => {
    const min = Math.max(0, Math.floor((agora.getTime() - instante) / 60_000));
    if (min < 60) return `${min} ${t("min")}`;
    if (min < 1440) return `${Math.floor(min / 60)} ${t("h")}`;
    const dias = Math.floor(min / 1440);
    return `${dias} ${dias === 1 ? t("dia") : t("dias")}`;
  };

  const primeiro = esperando[0];
  const hora = agora.getHours();
  const saudacao = hora < 12 ? t("Bom dia") : hora < 19 ? t("Boa tarde") : t("Boa noite");
  const primeiroNome = usuario.full_name?.trim().split(/\s+/)[0];

  // Atrasadas: repetidas juntas; marcar, reprogramar ou apagar em grupo.
  const [abertas, setAbertas] = useState(false);
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [dia, setDia] = useState("");
  const [apagando, setApagando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const grupos = juntarRepetidas(atrasadas);
  const escolhidas = grupos.filter((g) => marcadas.has(g.chave)).flatMap((g) => g.tarefas);

  async function mudarTarefas(lista: TarefaDoDia[], pedido: (x: TarefaDoDia) => RequestInit) {
    setOcupado(true);
    setFalhou(false);
    try {
      for (const tarefa of lista) {
        const res = await fetch(`/api/v1/tasks/${tarefa.id}`, pedido(tarefa));
        if (!res.ok) throw new Error("tarefas");
      }
      setMarcadas(new Set());
      setDia("");
    } catch {
      setFalhou(true);
    } finally {
      await cliente.invalidateQueries({ queryKey: ["mi-dia", "tarefas"] });
      setOcupado(false);
    }
  }
  const salvar = (corpo: object): RequestInit => ({
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  const marcar = (chave: string, ligado: boolean) =>
    setMarcadas((antes) => {
      const novas = new Set(antes);
      if (ligado) novas.add(chave);
      else novas.delete(chave);
      return novas;
    });

  const vazio = (texto: string) => <p className={`py-4 ${APAGADO}`}>{texto}</p>;
  const caixa = "size-5 shrink-0 accent-[var(--color-accent)] max-lg:size-6";

  return (
    <div className="vista-legivel flex w-full min-w-0 max-w-6xl flex-col gap-4 p-4 md:p-6 lg:p-8">
      <header className="flex min-w-0 flex-col">
        <h1 className="text-2xl font-semibold tracking-tight">
          {saudacao}
          {primeiroNome ? `, ${primeiroNome}` : ""}
        </h1>
        <p className={APAGADO}>
          {primeiro ? (
            <>
              {totalEsperando} {t("chats esperam resposta.")} {t("Comece por")}{" "}
              <b className="font-semibold text-text">{nomeDe(primeiro) ?? t("Sem nome")}</b>
              {`: ${t("é quem mais espera")}, ${haQuanto(esperaDesde(primeiro))}.`}
            </>
          ) : (
            t("Ninguém esperando resposta sua.")
          )}
        </p>
      </header>

      {(tareas.isError || conversas.isError || fila.isError || citas.isError || falhou) && (
        <p role="alert" className="rounded-[14px] border border-border p-3 text-sm">
          {t("Não foi possível carregar tudo. Tente de novo em instantes.")}
        </p>
      )}

      <div className="grid min-w-0 items-start gap-4 [@media(orientation:landscape)_and_(max-height:600px)]:grid-cols-2 lg:grid-cols-[1.3fr_1fr]">
        <Bloco id="responder" titulo={t("Responder agora")}>
          {esperando.length === 0 ? vazio(t("Ninguém esperando resposta sua.")) : null}
          {esperando.slice(0, LINHAS).map((c, i) => {
            const nome = nomeDe(c) ?? t("Sem nome");
            return (
              <div key={c.id} className={LINHA}>
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted-foreground text-xs font-semibold text-background"
                >
                  {iniciais(nome)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{nome}</p>
                  <p className={`truncate ${APAGADO}`}>{c.last_message_preview ?? ""}</p>
                </div>
                <span className={`shrink-0 ${APAGADO}`}>{haQuanto(esperaDesde(c))}</span>
                <Button asChild variant={i === 0 ? "default" : "secondary"} className="shrink-0">
                  <Link href={`/app/inbox?id=${c.id}`} aria-label={`${t("Responder")} ${nome}`}>
                    {t("Responder")}
                  </Link>
                </Button>
              </div>
            );
          })}
          {totalEsperando > Math.min(esperando.length, LINHAS) ? (
            <Link href="/app/inbox?filter=unassigned" className={ELO}>
              {t("Ver os demais")} ({totalEsperando - Math.min(esperando.length, LINHAS)}) ›
            </Link>
          ) : null}
        </Bloco>

        <div className="flex min-w-0 flex-col gap-4">
          <Bloco id="hoy" titulo={t("Hoje")}>
            <Subtitulo>
              {t("Compromissos")} · {citasDeHoje.length}
            </Subtitulo>
            {citasDeHoje.map((c) => (
              <div key={c.id} className={LINHA}>
                <span className={`w-12 shrink-0 ${APAGADO}`}>
                  {new Date(c.comeca).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.quemSeraAtendido ?? c.titulo}</p>
                  {c.quemSeraAtendido ? <p className={`truncate ${APAGADO}`}>{c.titulo}</p> : null}
                </div>
                <Link href="/app/agenda" className={ELO}>
                  {t("Abrir")}
                </Link>
              </div>
            ))}
            <Subtitulo>
              {t("Tarefas")} · {deHoje.length}
            </Subtitulo>
            {deHoje.slice(0, LINHAS).map((tarefa) => (
              <label key={tarefa.id} className={LINHA}>
                <input
                  type="checkbox"
                  className={caixa}
                  disabled={ocupado}
                  aria-label={`${t("Concluir")} ${tarefa.title}`}
                  onChange={() => void mudarTarefas([tarefa], () => salvar({ status: "done" }))}
                />
                <span className="line-clamp-2 min-w-0 flex-1 text-sm">{tarefa.title}</span>
                <span className={`shrink-0 ${APAGADO}`}>
                  {new Date(tarefa.due_date!).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </span>
              </label>
            ))}
            <Link href="/app/tasks" className={ELO}>
              {t("Ver tarefas")} ›
            </Link>
          </Bloco>

          <Bloco id="caer" titulo={`${t("Por cair")} · ${caer.length}`}>
            {caer.length === 0 ? vazio(t("Nenhuma conversa esfriando.")) : null}
            {caer.slice(0, LINHAS).map((c) => (
              <div key={c.id} className={LINHA}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{nomeDe(c) ?? t("Sem nome")}</p>
                  <p className={APAGADO}>
                    {t("Sem contato há")} {diasSemContato(c, agora)} {t("dias")}
                  </p>
                </div>
                <Link href={`/app/inbox?id=${c.id}`} className={ELO}>
                  {t("Escrever")}
                </Link>
              </div>
            ))}
          </Bloco>
        </div>
      </div>

      {atrasadas.length > 0 ? (
        <section data-testid="mi-dia-atrasadas" className="divide-y divide-border rounded-[14px] border border-border bg-surface px-4">
          <button
            type="button"
            className="flex min-h-14 w-full flex-wrap items-center gap-x-3 py-2 text-left"
            aria-expanded={abertas}
            onClick={() => setAbertas((v) => !v)}
          >
            <span className="text-base font-semibold">{t("Atrasadas")}</span>
            <span className="min-w-0 flex-1 text-sm">
              {atrasadas.length} {t("tarefas")}{" "}
              <span className="text-muted-foreground">
                · {t("a mais antiga venceu há")} {haQuanto(Date.parse(atrasadas[0]!.due_date!))}
              </span>
            </span>
            <span className="text-sm font-semibold text-accent">{abertas ? t("Ocultar") : t("Ver")}</span>
          </button>
          {abertas ? (
            <>
              <div className="flex flex-wrap items-center gap-2 py-2">
                <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className={caixa}
                    checked={marcadas.size > 0 && escolhidas.length === atrasadas.length}
                    onChange={(e) => setMarcadas(new Set(e.target.checked ? grupos.map((g) => g.chave) : []))}
                  />
                  {t("Selecionar todas")}
                </label>
                {escolhidas.length > 0 ? (
                  <>
                    <span className={APAGADO}>
                      {escolhidas.length} {t("tarefas")}
                    </span>
                    <Input
                      type="date"
                      aria-label={t("Novo prazo")}
                      className="h-11 w-auto lg:h-9"
                      value={dia}
                      onChange={(e) => setDia(e.target.value)}
                    />
                    <Button
                      variant="secondary"
                      disabled={!dia || ocupado}
                      onClick={() =>
                        void mudarTarefas(escolhidas, (x) => salvar({ due_date: prazoNoDia(x.due_date, dia) }))
                      }
                    >
                      {t("Reprogramar")}
                    </Button>
                    <Button variant="secondary" className="text-destructive" disabled={ocupado} onClick={() => setApagando(true)}>
                      {t("Apagar")}
                    </Button>
                  </>
                ) : null}
              </div>
              {grupos.map((grupo) => {
                const tarefa = grupo.tarefas[0]!;
                return (
                  <div key={grupo.chave} className={LINHA}>
                    <label className="flex min-w-0 flex-1 items-center gap-3">
                      <input
                        type="checkbox"
                        className={caixa}
                        checked={marcadas.has(grupo.chave)}
                        onChange={(e) => marcar(grupo.chave, e.target.checked)}
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold first-letter:uppercase">{grupo.titulo}</span>
                        <span className={APAGADO}>
                          {grupo.tarefas.length} {t("tarefas")} · {haQuanto(Date.parse(tarefa.due_date!))}
                        </span>
                      </span>
                    </label>
                    <Link
                      href={grupo.tarefas.length === 1 && tarefa.contact_id ? `/app/contacts/${tarefa.contact_id}` : "/app/tasks"}
                      className={ELO}
                    >
                      {t("Ver")} ›
                    </Link>
                  </div>
                );
              })}
            </>
          ) : null}
        </section>
      ) : null}

      <ConfirmarAcao
        aberto={apagando}
        aoMudar={setApagando}
        titulo={t("Apagar as tarefas marcadas?")}
        descricao={`${escolhidas.length} ${t("tarefas")}. ${t("Não dá para desfazer.")}`}
        acao={t("Apagar")}
        aoConfirmar={() => void mudarTarefas(escolhidas, () => ({ method: "DELETE" }))}
      />
    </div>
  );
}
