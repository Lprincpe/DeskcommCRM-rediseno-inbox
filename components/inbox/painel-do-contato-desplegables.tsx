"use client";

/**
 * A FICHA DO CLIENTE EM DESPLEGABLES (fork, dez/2026) — substitui as quatro abas.
 *
 * Mesma regra da casca anterior: este componente NÃO conhece o conteúdo de bloco
 * nenhum. Recebe os blocos já montados (`conteudo`, o mesmo mapa `data-modulo`)
 * e decide só ONDE cada um aparece: em qual desplegable (`SECAO_DO_BLOCO`) e se a
 * vista atual o mostra. A ordem dentro de cada desplegable é a da pessoa
 * ("Personalizar lateral"), e um bloco desligado lá continua desligado.
 *
 * Cada desplegable abre e fecha por conta própria (um `Accordion` por seção; o
 * componente da casa é de um-item-aberto, e aqui se quer independência).
 * Na vista simples, o que fica de fora não some: um botão leva à vista completa.
 */

import { useState, type ReactNode } from "react";

import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";
import type { IdModuloDaLateral, ModuloDaLateral } from "@/lib/inbox/modulos-da-lateral";
import { SECAO_DO_BLOCO, TITULO_DA_SECAO } from "@/lib/inbox/secoes-da-ficha";
import { SECOES_DA_FICHA, type SecaoDaFicha } from "@/lib/inbox/vista";

import { useVista } from "./vista-context";

interface Props {
  /** A faixa que já existia no painel (personalizar módulos, recolher). */
  topo: ReactNode;
  /** A identidade do contato (avatar, nome, telefone) — também fixa. */
  identidade: ReactNode;
  /** Avisos que convivem com o conteúdo (ex.: leitura desatualizada). */
  aviso?: ReactNode;
  /** Ordem e visibilidade escolhidas pela pessoa (#3008). */
  modulos: readonly ModuloDaLateral[];
  /** O bloco já montado de cada módulo — o mesmo mapa do painel. */
  conteudo: Record<IdModuloDaLateral, ReactNode>;
  /** A ação que encerra o atendimento comercial, no pé da ficha. */
  rodape?: ReactNode;
}

export function PainelDoContatoDesplegables({ topo, identidade, aviso, modulos, conteudo, rodape }: Props) {
  const t = useT();
  const { vista, setVista, secoes } = useVista();
  const [abertas, setAbertas] = useState<ReadonlySet<SecaoDaFicha>>(() => new Set<SecaoDaFicha>());
  // Tudo o que não é do dia a dia mora em «Mais», que começa fechado.
  const [mais, setMais] = useState(false);

  const visiveis = modulos.filter((m) => m.visivel);
  const noTopo = visiveis.filter((m) => SECAO_DO_BLOCO[m.id] === "topo");
  const blocosDa = (secao: SecaoDaFicha) => visiveis.filter((m) => SECAO_DO_BLOCO[m.id] === secao);

  // Os botões vizinhos dividem uma grade de duas colunas; o ímpar ocupa a linha.
  const grupos: ({ tipo: "bloco"; id: IdModuloDaLateral } | { tipo: "botoes"; ids: IdModuloDaLateral[] })[] = [];
  for (const m of noTopo) {
    const ultimo = grupos[grupos.length - 1];
    if (!m.id.startsWith("botao-")) grupos.push({ tipo: "bloco", id: m.id });
    else if (ultimo?.tipo === "botoes") ultimo.ids.push(m.id);
    else grupos.push({ tipo: "botoes", ids: [m.id] });
  }

  const comBloco = SECOES_DA_FICHA.filter((s) => blocosDa(s).length > 0);
  const mostradas = comBloco.filter((s) => secoes.includes(s));
  const escondidas = comBloco.length - mostradas.length;

  function alternar(secao: SecaoDaFicha, aberta: boolean) {
    setAbertas((atual) => {
      const novo = new Set(atual);
      if (aberta) novo.add(secao);
      else novo.delete(secao);
      return novo;
    });
  }

  return (
    <>
      <div
        data-testid="inbox-topo-do-contato"
        className="sticky -top-4 z-10 -mx-4 -mt-4 flex shrink-0 flex-col gap-2 border-b border-border bg-background px-4 pt-1 pb-2"
      >
        {topo}
        {identidade}
      </div>

      {/* A tarjeta de etapa vem ANTES da carteira (auditoría de diseño, M3): o
          dado mais usado por quem vende fica no topo, e a carteira — que quase
          sempre diz "sem vendedor" — desce um degrau.

          Os dois rolam com a ficha, e não ficam presos no topo: preso, o cartão
          de etapa (~180 px) somado à carteira (~95 px) tomava 60% da altura da
          ficha a 1366x768 e deixava ~270 px para os desplegables. */}
      {grupos.map((g) =>
        g.tipo === "bloco" ? (
          <div key={g.id} data-modulo={g.id} className="contents">
            {conteudo[g.id]}
          </div>
        ) : (
          <div key={g.ids[0]} className="grid grid-cols-2 gap-1.5" data-testid="inbox-acoes-rapidas">
            {g.ids.map((id) => {
              // Botão sem o que fazer nesta conversa não ocupa lugar na grade.
              const comConteudo = g.ids.filter((outro) => conteudo[outro]);
              const sobra = comConteudo.length % 2 === 1 && comConteudo[comConteudo.length - 1] === id;
              return (
                <div key={id} data-modulo={id} className={!conteudo[id] ? "hidden" : sobra ? "col-span-2 grid" : "grid"}>
                  {conteudo[id]}
                </div>
              );
            })}
          </div>
        ),
      )}

      {aviso}

      <button
        type="button"
        className="flex min-h-11 shrink-0 items-center justify-between border-t border-border text-sm font-semibold lg:min-h-8"
        aria-expanded={mais}
        data-testid="inbox-mais-do-painel"
        onClick={() => setMais((v) => !v)}
      >
        <span>{t("Mais")}</span>
        <span aria-hidden className="text-muted-foreground">{mais ? "▾" : "▸"}</span>
      </button>

      <div hidden={!mais} className={mais ? "flex flex-col gap-2" : "hidden"} data-testid="inbox-desplegables-do-contato" data-vista={vista}>
        {mostradas.map((secao) => (
          <Accordion
            key={secao}
            value={abertas.has(secao) ? secao : null}
            onValueChange={(v) => alternar(secao, v === secao)}
          >
            <AccordionItem
              value={secao}
              className="rounded-[14px] border-border bg-surface"
              summary={<span className="text-sm font-semibold">{t(TITULO_DA_SECAO[secao])}</span>}
              contentClassName="gap-4"
              mantenerMontado
            >
              <div data-secao={secao} className="flex flex-col gap-4">
                {blocosDa(secao).map((m) => (
                  <div key={m.id} data-modulo={m.id} className="contents">
                    {conteudo[m.id]}
                  </div>
                ))}
              </div>
            </AccordionItem>
          </Accordion>
        ))}
      </div>

      {mais && vista === "simples" && escondidas > 0 && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          data-testid="inbox-ver-toda-a-ficha"
          onClick={() => setVista("completa")}
        >
          {t("Ver toda a ficha")} ({escondidas})
        </Button>
      )}

      {mais && rodape}
    </>
  );
}
