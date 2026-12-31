"use client";

import { MemberInterfaceDialog } from "@/components/team/MemberInterfaceDialog";
import { useTagDeIdioma } from "@/hooks/i18n/useLocaleDeData";
import { useMemo, useState } from "react";
import { Paginacao } from "@/components/ui/paginacao";
import { toast } from "sonner";

import { useT } from "@/hooks/i18n/useT";
import { useTeamMembers, type TeamMember } from "@/hooks/team/useTeamMembers";
import { useChangeRole } from "@/hooks/team/useChangeRole";
import { useReactivateMember } from "@/hooks/team/useReactivateMember";
import { useRevokeMember } from "@/hooks/team/useRevokeMember";
import { useSetMemberPassword, useViewMemberPassword } from "@/hooks/team/useSetMemberPassword";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROLES, type Role } from "@/lib/schemas/team";
import { rotuloDoPapel } from "@/lib/auth/types";
import { DotsThree } from "@/lib/ui/icons";
import { rotuloDoMembro } from "@/lib/users/rotulo-do-atendente";

interface Props {
  currentUserId: string;
  canManage: boolean;
  /** Só o dono da instalação (o servidor confere de novo). */
  canSeePasswords?: boolean;
  /**
   * O menu da EMPRESA (#4864). O diálogo de interface do membro precisa dele
   * para oferecer como tela inicial só as portas que a empresa deixa visíveis:
   * o vínculo escolhe menos, nunca mais.
   */
  interfaceDaEmpresa?: unknown;
}

export function TeamMembersClient({ currentUserId, canManage, canSeePasswords, interfaceDaEmpresa }: Props) {
  const tagDoIdioma = useTagDeIdioma();
  const t = useT();
  const { data, isLoading, isError } = useTeamMembers();
  const changeRole = useChangeRole();
  const revoke = useRevokeMember();
  const reativar = useReactivateMember();
  const definirSenha = useSetMemberPassword();
  const [senhaDialog, setSenhaDialog] = useState<TeamMember | null>(null);
  const [senha, setSenha] = useState("");
  const [exigirTroca, setExigirTroca] = useState(false);
  const verSenha = useViewMemberPassword();
  const [senhaVista, setSenhaVista] = useState<{ quem: string; senha: string | null } | null>(null);

  const [pagina, setPagina] = useState(1);
  const [tamanho, setTamanho] = useState(20);
  const [ordemNome, setOrdemNome] = useState<"original" | "asc" | "desc">("original");
  const members = useMemo(() => {
    const lista = data?.data ?? [];
    if (ordemNome === "original") return lista;
    return [...lista].sort((a, b) => {
      const comparacao = rotuloDoMembro(a, t).localeCompare(rotuloDoMembro(b, t), undefined, {
        sensitivity: "base",
      });
      return ordemNome === "asc" ? comparacao : -comparacao;
    });
  }, [data, ordemNome, t]);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(members.length / tamanho)));
  const membrosVisiveis = members.slice((paginaAtual - 1) * tamanho, paginaAtual * tamanho);

  const [interfaceMember, setInterfaceMember] = useState<TeamMember | null>(null);
  const [revokeDialog, setRevokeDialog] = useState<TeamMember | null>(null);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{t("Carregando…")}</p>;
  }
  if (isError) {
    return <p className="text-sm text-destructive">{t("Erro ao carregar membros.")}</p>;
  }
  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("Nenhum membro ativo.")}</p>;
  }

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-between md:hidden"
        aria-label={`${t("Ordenar por")} ${t("Membro")}`}
        onClick={() => {
          setOrdemNome(ordemNome === "asc" ? "desc" : "asc");
          setPagina(1);
        }}
      >
        {t("Ordenar por")} {t("Membro")}{" "}
        {ordemNome === "asc" ? "↑" : ordemNome === "desc" ? "↓" : "↕"}
      </Button>
      <div className="rounded-md border">
        <Table className="max-md:block">
          <TableHeader className="max-md:hidden">
            <TableRow>
              <TableHead
                aria-sort={
                  ordemNome === "original"
                    ? "none"
                    : ordemNome === "asc"
                      ? "ascending"
                      : "descending"
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    setOrdemNome(ordemNome === "asc" ? "desc" : "asc");
                    setPagina(1);
                  }}
                >
                  {t("Membro")} {ordemNome === "asc" ? "↑" : ordemNome === "desc" ? "↓" : "↕"}
                </button>
              </TableHead>
              <TableHead>{t("Papel")}</TableHead>
              <TableHead>{t("Interface")}</TableHead>
              <TableHead>{t("Status")}</TableHead>
              <TableHead>{t("Última atividade")}</TableHead>
              {canManage ? <TableHead className="w-[80px]" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody className="max-md:block">
            {membrosVisiveis.map((m) => (
              <TableRow
                key={m.user_id}
                className="max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:px-4 max-md:py-2"
              >
                <TableCell className="max-md:basis-full max-md:p-0 max-md:wrap-anywhere">
                  <div className="font-medium">{rotuloDoMembro(m, t)}</div>
                  {m.email ? <div className="text-xs text-muted-foreground">{m.email}</div> : null}
                </TableCell>
                <TableCell className="max-md:p-0">
                  {canManage && m.user_id !== currentUserId ? (
                    <Select
                      value={m.role}
                      onValueChange={(v) =>
                        changeRole.mutate({ userId: m.user_id, role: v as Role })
                      }
                    >
                      <SelectTrigger
                        className="w-[130px]"
                        aria-label={`${t("Papel de")} ${rotuloDoMembro(m, t)}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {t(rotuloDoPapel(r))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="secondary">{t(rotuloDoPapel(m.role))}</Badge>
                  )}
                </TableCell>
                <TableCell className="max-md:p-0">
                  {canManage ? (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`${t("Interface de")} ${rotuloDoMembro(m, t)}`}
                      onClick={() => setInterfaceMember(m)}
                    >
                      {m.interface_settings?.destinos
                        ? t("Personalizada")
                        : m.interface_settings?.preset === "simplificada"
                          ? t("Simplificada")
                          : t("Completa")}
                    </Button>
                  ) : (
                    <span>
                      {m.interface_settings?.destinos
                        ? t("Personalizada")
                        : m.interface_settings?.preset === "simplificada"
                          ? t("Simplificada")
                          : t("Completa")}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-md:p-0">
                  {/*
                    "Revogado" vem ANTES dos outros dois: quem foi revogado tem
                    `accepted_at` preenchido (ele aceitou um dia), e sem esta
                    ordem apareceria como "Aceito" — dizendo o contrário do que
                    é. Até 2026-09-10 a linha nem chegava aqui: a rota filtrava
                    revogado fora e a pessoa simplesmente sumia da equipe.
                  */}
                  {m.revoked_at ? (
                    <Badge variant="destructive">{t("Revogado")}</Badge>
                  ) : m.accepted_at ? (
                    <Badge variant="default">{t("Aceito")}</Badge>
                  ) : (
                    <Badge variant="outline">{t("Pendente")}</Badge>
                  )}
                </TableCell>
                {/* No celular o cabeçalho some, e o rótulo vem do atributo. */}
                <TableCell
                  data-rotulo={t("Última atividade")}
                  className="text-sm text-muted-foreground max-md:flex-auto max-md:p-0 max-md:text-xs max-md:before:mr-1 max-md:before:content-[attr(data-rotulo)]"
                >
                  {m.last_sign_in_at
                    ? new Date(m.last_sign_in_at).toLocaleString(tagDoIdioma)
                    : "—"}
                </TableCell>
                {canManage ? (
                  <TableCell className="max-md:ml-auto max-md:p-0">
                    {m.user_id !== currentUserId ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={t("Ações")}>
                            <DotsThree size={20} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {/*
                            Revogar e reativar são exclusivos: oferecer os dois
                            na mesma linha convidaria ao clique errado. Sem o
                            ramo de reativar, a única volta era emitir convite
                            novo — caminho longo e cheio de beco, medido com
                            uma pessoa de verdade presa nele em 2026-09-10.
                          */}
                          {m.revoked_at ? (
                            <DropdownMenuItem
                              disabled={reativar.isPending}
                              onClick={() => void reativar.mutateAsync(m.user_id)}
                            >
                              {t("Devolver acesso")}
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => {
                                setSenha("");
                                setExigirTroca(false);
                                setSenhaDialog(m);
                              }}
                            >
                              {t("Definir senha")}
                            </DropdownMenuItem>
                          )}
                          {m.revoked_at || !canSeePasswords ? null : (
                            <DropdownMenuItem
                              onClick={async () => {
                                try {
                                  const res = await verSenha.mutateAsync(m.user_id);
                                  setSenhaVista({ quem: m.email ?? m.user_id, senha: res.data.password });
                                } catch {
                                  /* showApiError already triggered by the hook */
                                }
                              }}
                            >
                              {t("Ver senha")}
                            </DropdownMenuItem>
                          )}
                          {m.revoked_at ? null : (
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setRevokeDialog(m)}
                            >
                              {t("Revogar acesso")}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t("você")}</span>
                    )}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {members.length > 20 && (
        <Paginacao
          pagina={paginaAtual}
          totalDePaginas={Math.max(1, Math.ceil(members.length / tamanho))}
          total={members.length}
          tamanho={tamanho}
          onPagina={setPagina}
          onTamanho={(n) => {
            setTamanho(n);
            setPagina(1);
          }}
        />
      )}

      {interfaceMember && (
        <MemberInterfaceDialog
          key={interfaceMember.user_id}
          member={interfaceMember}
          interfaceDaEmpresa={interfaceDaEmpresa}
          onClose={() => setInterfaceMember(null)}
        />
      )}
      <Dialog open={!!senhaDialog} onOpenChange={(o) => !o && setSenhaDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Definir senha")}</DialogTitle>
            <DialogDescription>
              {senhaDialog?.email ?? senhaDialog?.user_id}.{" "}
              {t("Digite uma senha de pelo menos 12 caracteres e entregue à pessoa. Se ela esquecer, defina outra aqui.")}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!senhaDialog) return;
              try {
                await definirSenha.mutateAsync({ userId: senhaDialog.user_id, password: senha, exigirTroca });
                toast.success(t("Senha salva."));
                setSenha("");
                setSenhaDialog(null);
              } catch {
                /* showApiError already triggered by the hook */
              }
            }}
          >
            <Input
              aria-label={t("Senha")}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="off"
              minLength={12}
              maxLength={72}
            />
            {senha.length < 12 ? (
              <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
                {t("Caracteres que faltam:")} {12 - senha.length}
              </p>
            ) : null}
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={exigirTroca}
                onChange={(e) => setExigirTroca(e.target.checked)}
              />
              {t("Pedir que crie outra senha ao entrar")}
            </label>
            <DialogFooter className="mt-4">
              <Button type="button" variant="ghost" onClick={() => setSenhaDialog(null)}>
                {t("Cancelar")}
              </Button>
              <Button type="submit" disabled={definirSenha.isPending || senha.length < 12}>
                {t("Salvar")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!senhaVista} onOpenChange={(o) => !o && setSenhaVista(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Ver senha")}</DialogTitle>
            <DialogDescription>
              {senhaVista?.quem}.{" "}
              {senhaVista?.senha
                ? t("Esta é a senha definida por quem administra.")
                : t("Não há senha guardada: a pessoa criou a própria. Use Definir senha para pôr outra.")}
            </DialogDescription>
          </DialogHeader>
          {senhaVista?.senha ? (
            <code className="block rounded-md border bg-muted p-3 text-base break-all select-all">
              {senhaVista.senha}
            </code>
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={!!revokeDialog} onOpenChange={(o) => !o && setRevokeDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Revogar acesso")}</DialogTitle>
            <DialogDescription>
              {revokeDialog?.email ?? revokeDialog?.user_id}{" "}
              {t("perderá acesso ao tenant. Esta ação pode ser desfeita reconvidando o membro.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRevokeDialog(null)}>
              {t("Cancelar")}
            </Button>
            <Button
              variant="destructive"
              disabled={revoke.isPending}
              onClick={async () => {
                if (!revokeDialog) return;
                try {
                  await revoke.mutateAsync(revokeDialog.user_id);
                  toast.success(t("Acesso revogado."));
                  setRevokeDialog(null);
                } catch {
                  /* showApiError already triggered by the hook */
                }
              }}
            >
              {t("Revogar")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
