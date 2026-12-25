"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";
import { apiClient } from "@/lib/api/client";
import { CaretRight } from "@/lib/ui/icons";
import { nomeDoContato } from "@/lib/contacts/rotulo-do-contato";
import {
  diasSemContato,
  porCair,
  quemRespondeu,
  tarefasDeHoje,
  type ConversaDoDia,
  type TarefaDoDia,
} from "@/lib/mi-dia/listas";
import { juntarRepetidas } from "@/lib/tarefas/repetidas";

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

function Cartao({
  titulo,
  detalhe,
  href,
  acao,
  principal = true,
}: {
  titulo: string;
  detalhe: string;
  href: string;
  acao: string;
  principal?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface-elevated p-3.5">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium">{titulo}</p>
        <p className="truncate text-sm text-muted-foreground">{detalhe}</p>
      </div>
      <Button asChild variant={principal ? "default" : "outline"} className="min-h-11 shrink-0 px-4">
        <Link href={href}>{acao}</Link>
      </Button>
    </li>
  );
}

function Seccion({ id, titulo, vacio, children }: { id: string; titulo: string; vacio: string; children: React.ReactNode[] }) {
  return (
    <section aria-labelledby={`mi-dia-${id}`} data-testid={`mi-dia-${id}`} className="flex min-w-0 flex-col gap-2">
      <h2 id={`mi-dia-${id}`} className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {titulo}
      </h2>
      {children.length > 0 ? (
        <ul className="flex flex-col gap-2">{children}</ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{vacio}</p>
      )}
    </section>
  );
}

export function MiDiaClient({ comandosFila }: { comandosFila: string }) {
  const t = useT();
  const tareas = useMinhasTarefas();
  const conversas = useMinhasConversas();
  const fila = useFila(comandosFila);
  const naFila = fila.data?.conversas ?? [];
  const totalNaFila = fila.data?.total ?? 0;
  const agora = useMemo(() => new Date(), [tareas.dataUpdatedAt, conversas.dataUpdatedAt]);

  const hoy = useMemo(() => tarefasDeHoje(tareas.data ?? [], agora), [tareas.data, agora]);
  const respondieron = useMemo(() => quemRespondeu(conversas.data ?? []), [conversas.data]);
  const caer = useMemo(() => porCair(conversas.data ?? [], agora), [conversas.data, agora]);
  // Vencidas antes de hoje ficam à parte: não são "de hoje".
  const inicioDeHoje = new Date(agora).setHours(0, 0, 0, 0);
  const vencida = (due: string | null | undefined) => !!due && new Date(due).getTime() < inicioDeHoje;
  const atrasadas = hoy.filter((x) => vencida(x.due_date));
  const deHoje = hoy.filter((x) => !vencida(x.due_date));

  const quando = (due: string | null | undefined) =>
    due ? new Date(due).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) : "";
  const cartaoDaTarefa = (tarefa: TarefaDoDia) => (
    <Cartao
      key={tarefa.id}
      titulo={tarefa.title}
      detalhe={quando(tarefa.due_date)}
      href={tarefa.contact_id ? `/app/contacts/${tarefa.contact_id}` : "/app/tasks"}
      acao={tarefa.contact_id ? t("Abrir") : t("Ver tarefa")}
    />
  );
  // As repetidas viram uma linha que se abre, como na tela de Tarefas.
  const emBlocos = (lista: TarefaDoDia[]) => {
    const blocos = juntarRepetidas(lista);
    const itens = blocos.slice(0, 10).map((bloco) =>
      bloco.tarefas.length < 2 ? (
        cartaoDaTarefa(bloco.tarefas[0]!)
      ) : (
        <li key={bloco.chave}>
          <details className="group/bloco rounded-xl bg-surface-elevated" data-testid="mi-dia-repetidas">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 p-3.5 text-sm font-medium">
              <CaretRight size={14} aria-hidden className="shrink-0 text-muted-foreground transition-transform group-open/bloco:rotate-90" />
              <span className="line-clamp-2 min-w-0 flex-1 first-letter:uppercase">{bloco.titulo}</span>
              <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                {bloco.tarefas.length}
              </span>
            </summary>
            <ul className="flex flex-col gap-2 p-2">{bloco.tarefas.map(cartaoDaTarefa)}</ul>
          </details>
        </li>
      ),
    );
    if (blocos.length > 10) {
      itens.push(
        <li key="ver-todas">
          <Button asChild variant="outline" className="min-h-11 w-full">
            <Link href="/app/tasks">{t("Ver todas")}</Link>
          </Button>
        </li>,
      );
    }
    return itens;
  };

  return (
    <div className="vista-legivel flex w-full min-w-0 max-w-5xl flex-col gap-5 p-4 md:p-6">
      <header className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("Meu dia")}</h1>
        <p className="text-sm text-muted-foreground">
          {hoy.length} {t("compromissos")} · {respondieron.length} {t("responderam")} · {totalNaFila} {t("na fila")} · {caer.length} {t("por cair")}
        </p>
      </header>

      {(tareas.isError || conversas.isError || fila.isError) && (
        <p role="alert" className="rounded-xl border border-border p-3 text-sm">
          {t("Não foi possível carregar tudo. Tente de novo em instantes.")}
        </p>
      )}

      {/* Tudo à vista: primeiro quem está esperando, depois o dia; o atrasado por último. */}
      <div className="grid min-w-0 items-start gap-6 [@media(orientation:landscape)_and_(max-height:600px)]:grid-cols-2 lg:grid-cols-2">
        <Seccion id="respondieron" titulo={`${t("Responderam")} ${respondieron.length}`} vacio={t("Ninguém esperando resposta sua.")}>
          {respondieron.map((c) => (
            <Cartao
              key={c.id}
              titulo={nomeDoContato({ name: c.contacts?.name, display_name: c.contacts?.display_name }) ?? t("Sem nome")}
              detalhe={c.last_message_preview ?? ""}
              href={`/app/inbox?id=${c.id}`}
              acao={t("Responder")}
            />
          ))}
        </Seccion>
        <Seccion id="fila" titulo={`${t("Na fila")} ${totalNaFila}`} vacio={t("Ninguém na fila.")}>
          {[
            ...naFila.map((c) => (
              <Cartao
                key={c.id}
                titulo={nomeDoContato({ name: c.contacts?.name, display_name: c.contacts?.display_name }) ?? t("Sem nome")}
                detalhe={c.last_message_preview ?? ""}
                href={`/app/inbox?id=${c.id}`}
                acao={t("Abrir")}
                principal={false}
              />
            )),
            ...(totalNaFila > naFila.length
              ? [
                  <li key="ver-fila">
                    <Button asChild variant="outline" className="min-h-11 w-full">
                      <Link href="/app/inbox?filter=unassigned">{t("Ver todas")}</Link>
                    </Button>
                  </li>,
                ]
              : []),
          ]}
        </Seccion>
        <Seccion id="hoy" titulo={`${t("Hoje")} ${deHoje.length}`} vacio={t("Nada combinado para hoje.")}>
          {emBlocos(deHoje)}
        </Seccion>
        <Seccion id="caer" titulo={`${t("Por cair")} ${caer.length}`} vacio={t("Nenhuma conversa esfriando.")}>
          {caer.map((c) => (
            <Cartao
              key={c.id}
              titulo={nomeDoContato({ name: c.contacts?.name, display_name: c.contacts?.display_name }) ?? t("Sem nome")}
              detalhe={`${t("Sem contato há")} ${diasSemContato(c, agora)} ${t("dias")}`}
              href={`/app/inbox?id=${c.id}`}
              acao={t("Escrever")}
              principal={false}
            />
          ))}
        </Seccion>
        {atrasadas.length > 0 ? (
          <Seccion id="atrasadas" titulo={`${t("Atrasadas")} ${atrasadas.length}`} vacio="">
            {emBlocos(atrasadas)}
          </Seccion>
        ) : null}
      </div>
    </div>
  );
}
