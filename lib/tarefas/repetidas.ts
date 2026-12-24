import type { Tarefa } from "./tipos";

export interface BlocoDeTarefas {
  chave: string;
  titulo: string;
  tarefas: Tarefa[];
}

/** "Leslie: Último aviso " e "Ana: último  aviso" são a mesma tarefa. */
export function tituloSemPessoa(titulo: string): string {
  return titulo.replace(/^[^:]{1,40}:\s+(?=\S)/, "").replace(/\s+/g, " ").trim();
}

/**
 * Junta as tarefas de mesmo título dentro de uma faixa de prazo. A ordem é a da
 * primeira de cada bloco; quem não se repete fica num bloco de uma só.
 */
export function juntarRepetidas(tarefas: Tarefa[]): BlocoDeTarefas[] {
  const blocos = new Map<string, BlocoDeTarefas>();
  for (const tarefa of tarefas) {
    const titulo = tituloSemPessoa(tarefa.title);
    const chave = titulo.toLocaleLowerCase();
    const bloco = blocos.get(chave);
    if (bloco) bloco.tarefas.push(tarefa);
    else blocos.set(chave, { chave, titulo, tarefas: [tarefa] });
  }
  return [...blocos.values()];
}
