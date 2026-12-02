import { Produto } from './produto';

export interface ItemVenda {
  id?: number;
  /** No envio basta informar o id do produto: { id: 1 } */
  produto: Pick<Produto, 'id'> & Partial<Produto>;
  quantidade: number;
  precoUnitario: number;
}

export interface Venda {
  id?: number;
  dataVenda?: string;
  valorTotal?: number;
  status: string;
  itens: ItemVenda[];
}

/** Item do carrinho na tela de nova venda (só existe no frontend). */
export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}
