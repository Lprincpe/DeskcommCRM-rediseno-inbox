"use client";

/**
 * FICHA RÁPIDA: os dados que o negócio marcou como importantes, no alto do
 * painel da conversa. Salva sozinha quando a pessoa para de digitar, com
 * Desfazer. Não há um segundo sistema de campos: são os mesmos campos
 * personalizados do funil (`ficha_rapida: true`), gravados pelas mesmas rotas.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { CustomFieldsEditor, type CustomFieldDef } from "@/components/contacts/CustomFieldsEditor";
import { PreencherPelaMensagem } from "@/components/inbox/PreencherPelaMensagem";
import { Input } from "@/components/ui/input";
import { useUpdateContact } from "@/hooks/contacts/useUpdateContact";
import { useT } from "@/hooks/i18n/useT";
import { useEditLead } from "@/hooks/kanban/useUpdateLead";
import { apiClient } from "@/lib/api/client";
import { soChavesAlteradas } from "@/lib/leads/custom-fields-so-diff";
import { aplicarDatasDeTermino } from "@/lib/leads/data-de-termino";

export interface DadosDoContatoNaFicha {
  name: string | null;
  custom_fields: Record<string, unknown>;
  campos: CustomFieldDef[];
}

interface Rascunho {
  nome: string;
  contato: Record<string, unknown>;
  negocio: Record<string, unknown>;
}

interface Props {
  contactId: string;
  nome: string | null;
  camposDoContato: CustomFieldDef[];
  valoresDoContato: Record<string, unknown>;
  negocio: { id: string; pipeline_id: string; custom_fields: Record<string, unknown> | null } | null;
  camposDoNegocio: CustomFieldDef[];
  /** O bloco de valor do negócio, que já salva sozinho. */
  valor: ReactNode;
  podeEditar: boolean;
  onSalvo: () => void;
  /** O bloco recolhido dos demais dados do contato: sem nome e fechado. */
  recolhida?: boolean;
  /** Nome do funil, quando o negócio da ficha não é o que está em foco. */
  deOndeVem?: string | null;
  /** Com a conversa, a ficha oferece "Preencher a partir da mensagem". */
  conversationId?: string;
  /** Falso bloqueia os campos `so_gerente_altera` já preenchidos (quem barra é o servidor). */
  ehGerente?: boolean;
}

export function FichaRapida({
  contactId,
  nome,
  camposDoContato,
  valoresDoContato,
  negocio,
  camposDoNegocio,
  valor,
  podeEditar,
  onSalvo,
  recolhida = false,
  conversationId,
  ehGerente = true,
  deOndeVem,
}: Props) {
  const t = useT();
  const editarContato = useUpdateContact(contactId);
  const editarNegocio = useEditLead(negocio?.pipeline_id ?? "");
  const inicial: Rascunho = {
    nome: nome ?? "",
    contato: valoresDoContato,
    negocio: negocio?.custom_fields ?? {},
  };
  const [rascunho, setRascunho] = useState(inicial);
  const [gravado, setGravado] = useState(inicial);
  const [anterior, setAnterior] = useState<Rascunho | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Chegou leitura mais nova (a ficha abriu com o dado guardado): acompanha,
  // a não ser que haja algo digitado e ainda não gravado.
  const assinatura = JSON.stringify(inicial);
  const [vista, setVista] = useState(assinatura);
  if (vista !== assinatura) {
    setVista(assinatura);
    if (JSON.stringify(rascunho) === JSON.stringify(gravado)) {
      setRascunho(inicial);
      setGravado(inicial);
    }
  }

  // O que ficou por salvar quando o bloco some (troca de conversa) sai na desmontagem.
  const pendente = useRef<(() => void) | null>(null);
  useEffect(() => () => pendente.current?.(), []);

  useEffect(() => {
    const nomeNovo = rascunho.nome.trim();
    const mudouNome = nomeNovo !== "" && nomeNovo !== gravado.nome.trim();
    const doContato = soChavesAlteradas(gravado.contato, rascunho.contato);
    const doNegocio = soChavesAlteradas(gravado.negocio, rascunho.negocio);
    const mudouContato = Object.keys(doContato).length > 0;
    const mudouNegocio = negocio !== null && Object.keys(doNegocio).length > 0;
    if (!mudouNome && !mudouContato && !mudouNegocio) {
      pendente.current = null;
      return;
    }
    const gravar = async () => {
      pendente.current = null;
      setSalvando(true);
      try {
        if (mudouNome || mudouContato) {
          const patch: { name?: string; custom_fields?: Record<string, unknown> } = {};
          if (mudouNome) patch.name = nomeNovo;
          if (mudouContato) {
            // O PATCH do contato SUBSTITUI o mapa: relê antes para não apagar
            // o que outra tela ou pessoa gravou nesse meio tempo.
            const atual = await apiClient.get<{ data: { custom_fields?: Record<string, unknown> | null } }>(
              `/api/v1/contacts/${contactId}`,
            );
            patch.custom_fields = { ...(atual.data.custom_fields ?? {}), ...doContato };
          }
          await editarContato.mutateAsync(patch);
        }
        if (mudouNegocio && negocio) {
          await editarNegocio.mutateAsync({ leadId: negocio.id, patch: { custom_fields: doNegocio } });
        }
        setAnterior(gravado);
        setGravado(rascunho);
        onSalvo();
      } catch {
        // os hooks já mostram o erro
      } finally {
        setSalvando(false);
      }
    };
    pendente.current = () => void gravar();
    const id = setTimeout(() => void gravar(), 1200);
    return () => clearTimeout(id);
    // Só a mudança dos valores dispara: os hooks e `onSalvo` mudam a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rascunho, gravado]);

  const Caixa = recolhida ? "section" : "details";

  function desfazer() {
    if (!anterior) return;
    // Chave que não existia volta como `null`, para o diff enxergar a volta.
    const volta = (antes: Record<string, unknown>, agora: Record<string, unknown>) =>
      Object.fromEntries(Object.keys(agora).map((c) => [c, antes[c] ?? null]));
    setRascunho({
      nome: anterior.nome,
      contato: volta(anterior.contato, gravado.contato),
      negocio: volta(anterior.negocio, gravado.negocio),
    });
    setAnterior(null);
  }

  // A chave de um campo do contato pode repetir a de um do negócio: o prefixo separa.
  const prefixar = (p: "c" | "n", campos: CustomFieldDef[]) => campos.map((c) => ({ ...c, key: `${p}:${c.key}` }));
  const camposLegiveis = [
    { key: "nome", label: t("Nome"), type: "text", aliases: ["nome", "nombre"] },
    ...prefixar("c", camposDoContato),
    ...(negocio ? prefixar("n", camposDoNegocio) : []),
  ];
  const atuais: Record<string, unknown> = { nome: rascunho.nome };
  for (const [k, v] of Object.entries(rascunho.contato)) atuais[`c:${k}`] = v;
  for (const [k, v] of Object.entries(rascunho.negocio)) atuais[`n:${k}`] = v;

  function aceitar(valores: Record<string, string | number>) {
    setRascunho((r) => {
      const contato = { ...r.contato };
      const doNegocio = { ...r.negocio };
      let novoNome = r.nome;
      for (const [chave, v] of Object.entries(valores)) {
        if (chave === "nome") novoNome = String(v);
        else if (chave.startsWith("c:")) contato[chave.slice(2)] = v;
        else doNegocio[chave.slice(2)] = v;
      }
      return {
        nome: novoNome,
        contato: aplicarDatasDeTermino(camposDoContato, r.contato, contato),
        negocio: aplicarDatasDeTermino(camposDoNegocio, r.negocio, doNegocio),
      };
    });
  }

  return (
    <Caixa
      {...(recolhida ? {} : { open: true })}
      data-testid={recolhida ? "inbox-dados-do-contato" : "inbox-ficha-rapida"}
      className="ficha-compacta border-t border-border"
    >
      {!recolhida && (
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-text lg:min-h-8">
          {t("Dados rápidos")}
          {deOndeVem ? <span className="ml-1 font-normal text-muted-foreground">· {deOndeVem}</span> : null}
        </summary>
      )}
      {conversationId && podeEditar && (
        <PreencherPelaMensagem conversationId={conversationId} campos={camposLegiveis} atuais={atuais} onAceitar={aceitar} />
      )}
      <fieldset disabled={!podeEditar} className="min-w-0">
        {!recolhida && (
          <label className="linha">
            <span>{t("Nome")}</span>
            <Input
              data-testid="ficha-rapida-nome"
              value={rascunho.nome}
              onChange={(e) => setRascunho((r) => ({ ...r, nome: e.target.value }))}
            />
          </label>
        )}
        {camposDoContato.length > 0 && (
          <CustomFieldsEditor
            fields={camposDoContato}
            value={rascunho.contato}
            onChange={(contato) => setRascunho((r) => ({ ...r, contato }))}
            mode="contact"
            disabled={!podeEditar}
            className="campos gap-0 md:grid-cols-1"
          />
        )}
        {camposDoNegocio.length > 0 && negocio && (
          <CustomFieldsEditor
            fields={camposDoNegocio}
            value={rascunho.negocio}
            onChange={(valores) => setRascunho((r) => ({ ...r, negocio: valores }))}
            mode="lead"
            leadId={negocio.id}
            travadosPorGravado={ehGerente ? undefined : gravado.negocio}
            disabled={!podeEditar}
            className="campos gap-0 md:grid-cols-1"
          />
        )}
        {valor}
      </fieldset>
      {salvando || anterior ? (
        <div role="status" className="flex min-h-11 items-center gap-2 text-xs text-muted-foreground lg:min-h-7">
          <span>{salvando ? t("Salvando…") : t("Salvo")}</span>
          {!salvando && anterior ? (
            <button type="button" className="min-h-11 underline lg:min-h-7" onClick={desfazer}>
              {t("Desfazer")}
            </button>
          ) : null}
        </div>
      ) : null}
    </Caixa>
  );
}
