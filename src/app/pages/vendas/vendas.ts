import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { Produto } from '../../models/produto';
import { ItemCarrinho, Venda } from '../../models/venda';
import { mensagemDeErro } from '../../services/erro-api';
import { ProductService } from '../../services/product.service';
import { VendaService } from '../../services/venda.service';

@Component({
  selector: 'app-vendas',
  imports: [
    FormsModule,
    CurrencyPipe,
    DatePipe,
    ButtonModule,
    CardModule,
    DialogModule,
    InputNumberModule,
    SelectModule,
    TableModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './vendas.html',
  styleUrl: './vendas.css',
})
export class Vendas implements OnInit {
  private readonly produtoService = inject(ProductService);
  private readonly vendaService = inject(VendaService);
  private readonly messageService = inject(MessageService);

  readonly produtos = signal<Produto[]>([]);
  readonly vendas = signal<Venda[]>([]);
  readonly carrinho = signal<ItemCarrinho[]>([]);
  readonly carregandoVendas = signal(false);
  readonly finalizando = signal(false);

  /** Campos do "adicionar item" */
  produtoSelecionado: Produto | null = null;
  quantidade = 1;

  /** Venda aberta no modal de detalhes */
  readonly vendaDetalhe = signal<Venda | null>(null);
  dialogDetalhe = false;

  /** Só produtos ativos e com estoque podem ser vendidos */
  readonly produtosDisponiveis = computed(() => this.produtos().filter((p) => p.ativo && p.estoque > 0));

  /** Total da venda, recalculado automaticamente a cada mudança no carrinho */
  readonly total = computed(() => this.carrinho().reduce((soma, item) => soma + this.subtotal(item), 0));

  readonly totalItens = computed(() => this.carrinho().reduce((soma, item) => soma + item.quantidade, 0));

  ngOnInit(): void {
    this.carregarProdutos();
    this.carregarVendas();
  }

  carregarProdutos(): void {
    this.produtoService.listar().subscribe({
      next: (lista) => this.produtos.set(lista),
      error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível carregar os produtos.')),
    });
  }

  carregarVendas(): void {
    this.carregandoVendas.set(true);
    this.vendaService.listar().subscribe({
      next: (lista) => {
        // mais recentes primeiro
        this.vendas.set([...lista].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)));
        this.carregandoVendas.set(false);
      },
      error: (erro) => {
        this.carregandoVendas.set(false);
        this.erro(mensagemDeErro(erro, 'Não foi possível carregar o histórico de vendas.'));
      },
    });
  }

  // ---------- Carrinho ----------

  subtotal(item: ItemCarrinho): number {
    return item.produto.preco * item.quantidade;
  }

  /** Quanto ainda pode ser adicionado do produto selecionado, considerando o que já está no carrinho */
  maximoDisponivel(produto: Produto | null): number {
    if (!produto) {
      return 1;
    }
    const noCarrinho = this.carrinho().find((i) => i.produto.id === produto.id)?.quantidade ?? 0;
    return Math.max(produto.estoque - noCarrinho, 0);
  }

  /** Limite do campo quantidade: sem produto selecionado não há limite (a validação ocorre ao adicionar) */
  limiteQuantidade(): number | null {
    return this.produtoSelecionado ? Math.max(this.maximoDisponivel(this.produtoSelecionado), 1) : null;
  }

  adicionarItem(): void {
    const produto = this.produtoSelecionado;
    if (!produto) {
      this.aviso('Selecione um produto.');
      return;
    }
    if (!this.quantidade || this.quantidade < 1) {
      this.aviso('A quantidade deve ser no mínimo 1.');
      return;
    }
    if (this.quantidade > this.maximoDisponivel(produto)) {
      this.aviso(`Estoque insuficiente para "${produto.nome}". Disponível: ${this.maximoDisponivel(produto)}.`);
      return;
    }

    const quantidade = this.quantidade;
    this.carrinho.update((itens) => {
      const existente = itens.find((i) => i.produto.id === produto.id);
      if (existente) {
        // produto já está no carrinho: só soma a quantidade
        return itens.map((i) => (i === existente ? { ...i, quantidade: i.quantidade + quantidade } : i));
      }
      return [...itens, { produto, quantidade }];
    });

    this.produtoSelecionado = null;
    this.quantidade = 1;
  }

  alterarQuantidade(item: ItemCarrinho, quantidade: number | null): void {
    const nova = Math.min(Math.max(quantidade ?? 1, 1), item.produto.estoque);
    this.carrinho.update((itens) => itens.map((i) => (i === item ? { ...i, quantidade: nova } : i)));
  }

  removerItem(item: ItemCarrinho): void {
    this.carrinho.update((itens) => itens.filter((i) => i !== item));
  }

  limparCarrinho(): void {
    this.carrinho.set([]);
    this.produtoSelecionado = null;
    this.quantidade = 1;
  }

  finalizarVenda(): void {
    if (this.carrinho().length === 0) {
      this.aviso('Adicione pelo menos um produto à venda.');
      return;
    }

    // Usuário não é enviado: o campo é opcional no backend
    const venda: Venda = {
      status: 'FINALIZADA',
      itens: this.carrinho().map((item) => ({
        produto: { id: item.produto.id },
        quantidade: item.quantidade,
        precoUnitario: item.produto.preco,
      })),
    };

    this.finalizando.set(true);
    this.vendaService.criar(venda).subscribe({
      next: (salva) => {
        this.finalizando.set(false);
        this.messageService.add({
          severity: 'success',
          summary: 'Venda realizada',
          detail: `Venda #${salva.id} registrada. Total: ${this.formatarMoeda(salva.valorTotal ?? 0)}.`,
        });
        this.limparCarrinho();
        this.carregarVendas();
      },
      error: (erro) => {
        this.finalizando.set(false);
        this.erro(mensagemDeErro(erro, 'Não foi possível registrar a venda.'));
      },
    });
  }

  // ---------- Histórico ----------

  quantidadeItens(venda: Venda): number {
    return venda.itens?.reduce((soma, item) => soma + item.quantidade, 0) ?? 0;
  }

  verDetalhes(venda: Venda): void {
    this.vendaDetalhe.set(venda);
    this.dialogDetalhe = true;
  }

  severidadeStatus(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (status) {
      case 'FINALIZADA':
        return 'success';
      case 'ABERTA':
        return 'info';
      case 'CANCELADA':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  // ---------- Mensagens ----------

  private formatarMoeda(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  private aviso(detalhe: string): void {
    this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: detalhe });
  }

  private erro(detalhe: string): void {
    this.messageService.add({ severity: 'error', summary: 'Erro', detail: detalhe, life: 6000 });
  }
}
