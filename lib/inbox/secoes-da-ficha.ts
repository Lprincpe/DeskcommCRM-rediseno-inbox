/**
 * ONDE MORA CADA BLOCO DA FICHA, NOS DESPLEGABLES (fork, dez/2026).
 *
 * Substitui o mapa das quatro abas (`abas-do-contato.ts`) na tela: a ficha agora
 * é uma pilha de desplegables independentes. O mapa é FECHADO no catálogo de
 * módulos — bloco novo sem seção aqui não compila, então nenhum bloco fica órfão.
 * A carteira segue fixa no topo, fora dos desplegables.
 */

import type { IdModuloDaLateral } from "./modulos-da-lateral";
import type { SecaoDaFicha } from "./vista";

export const SECAO_DO_BLOCO: Record<IdModuloDaLateral, SecaoDaFicha | "topo"> = {
  etapa: "topo",
  "ficha-rapida": "topo",
  "dados-do-contato": "topo",
  carteira: "dados",
  "botao-compromisso": "topo",
  "botao-negocio": "negocio",
  "botao-tarefa": "atividade",
  "botao-contato": "dados",
  leads: "negocio",
  compras: "negocio",
  pedidos: "negocio",
  anotacoes: "atividade",
  tarefas: "atividade",
  demandas: "negocio",
  tags: "dados",
  contato: "dados",
  anuncio: "dados",
  "perfil-enriquecido": "dados",
  hospedagem: "dados",
  followup: "automacao",
  memoria: "automacao",
  roteiros: "automacao",
  atividade: "atividade",
  acervo: "atividade",
};

/** O título de cada desplegable (chave do dicionário, em português). */
export const TITULO_DA_SECAO: Record<SecaoDaFicha, string> = {
  negocio: "Negócio",
  atividade: "Atividade",
  dados: "Dados",
  automacao: "Automação",
};
