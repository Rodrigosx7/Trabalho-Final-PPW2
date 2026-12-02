import { Categoria } from './categoria';

export interface Produto {
  id?: number;
  nome: string;
  descricao?: string | null;
  preco: number;
  estoque: number;
  ativo: boolean;
  dataCadastro?: string;
  /** No envio basta informar o id da categoria: { id: 1 } */
  categoria: Pick<Categoria, 'id'> & Partial<Categoria>;
}
