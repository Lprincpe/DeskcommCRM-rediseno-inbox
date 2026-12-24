import type { Tarefa } from "./tipos";

export interface BlocoDeTarefas<T extends { title: string } = Tarefa> {
  chave: string;
  titulo: string;
  tarefas: T[];
}

/** "Leslie: Último aviso " e "Ana: último  aviso" são a mesma tarefa. */
export function tituloSemPessoa(titulo: string): string {
  return titulo.replace(/^[^:]{1,40}:\s+(?=\S)/, "").replace(/\s+/g, " ").trim();
}

/**
 * Junta as tarefas de mesmo título dentro de uma faixa de prazo. A ordem é a da
 * primeira de cada bloco; quem não se repete fica num bloco de uma só.
 */
export function juntarRepetidas<T extends { title: string }>(tarefas: T[]): BlocoDeTarefas<T>[] {
  const blocos = new Map<string, BlocoDeTarefas<T>>();
  for (const tarefa of tarefas) {
    const titulo = tituloSemPessoa(tarefa.title);
    const chave = titulo.toLocaleLowerCase();
    const bloco = blocos.get(chave);
    if (bloco) bloco.tarefas.push(tarefa);
    else blocos.set(chave, { chave, titulo, tarefas: [tarefa] });
  }
  return [...blocos.values()];
}

/** A tarefa muda de dia e mantém a hora marcada; sem prazo, fica às 9h. */
export function prazoNoDia(prazoAtual: string | null | undefined, dia: string): string {
  const [ano, mes, d] = dia.split("-").map(Number);
  const antes = prazoAtual ? new Date(prazoAtual) : null;
  return new Date(ano!, mes! - 1, d!, antes?.getHours() ?? 9, antes?.getMinutes() ?? 0).toISOString();
}
