import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { Categoria } from '../../models/categoria';
import { Produto } from '../../models/produto';
import { CategoriaService } from '../../services/categoria.service';
import { mensagemDeErro } from '../../services/erro-api';
import { ProdutoService } from '../../services/produto.service';

@Component({
  selector: 'app-produtos',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    ButtonModule,
    CardModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    TableModule,
    TagModule,
    TextareaModule,
    ToggleSwitchModule,
    ToolbarModule,
    TooltipModule,
  ],
  templateUrl: './produtos.html',
  styleUrl: './produtos.css',
})
export class Produtos implements OnInit {
  private readonly produtoService = inject(ProdutoService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly fb = inject(FormBuilder);

  readonly produtos = signal<Produto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);

  readonly dialogProduto = signal(false);
  readonly dialogCategoria = signal(false);
  /** id do produto em edição; null quando é um cadastro novo */
  readonly produtoEditandoId = signal<number | null>(null);

  readonly formProduto = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    descricao: ['', Validators.maxLength(500)],
    preco: [null as number | null, [Validators.required, Validators.min(0.01)]],
    estoque: [0 as number | null, [Validators.required, Validators.min(0)]],
    categoriaId: [null as number | null, Validators.required],
    ativo: [true],
  });

  readonly formCategoria = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    descricao: ['', Validators.maxLength(255)],
  });

  ngOnInit(): void {
    this.carregarProdutos();
    this.carregarCategorias();
  }

  carregarProdutos(): void {
    this.carregando.set(true);
    this.produtoService.listar().subscribe({
      next: (lista) => {
        this.produtos.set(lista);
        this.carregando.set(false);
      },
      error: (erro) => {
        this.carregando.set(false);
        this.erro(mensagemDeErro(erro, 'Não foi possível carregar os produtos.'));
      },
    });
  }

  carregarCategorias(): void {
    this.categoriaService.listar().subscribe({
      next: (lista) => this.categorias.set(lista),
      error: (erro) => this.erro(mensagemDeErro(erro, 'Não foi possível carregar as categorias.')),
    });
  }

  // ---------- Produto ----------

  novoProduto(): void {
    this.produtoEditandoId.set(null);
    this.formProduto.reset({ nome: '', descricao: '', preco: null, estoque: 0, categoriaId: null, ativo: true });
    this.dialogProduto.set(true);
  }

  editarProduto(produto: Produto): void {
    this.produtoEditandoId.set(produto.id ?? null);
    this.formProduto.reset({
      nome: produto.nome,
      descricao: produto.descricao ?? '',
      preco: produto.preco,
      estoque: produto.estoque,
      categoriaId: produto.categoria?.id ?? null,
      ativo: produto.ativo,
    });
    this.dialogProduto.set(true);
  }

  salvarProduto(): void {
    if (this.formProduto.invalid) {
      this.formProduto.markAllAsTouched();
      this.formProduto.markAllAsDirty();
      this.aviso('Preencha os campos obrigatórios corretamente.');
      return;
    }

    const valores = this.formProduto.getRawValue();
    const produto: Produto = {
      nome: valores.nome!.trim(),
      descricao: valores.descricao?.trim() || null,
      preco: valores.preco!,
      estoque: valores.estoque!,
      ativo: valores.ativo ?? true,
      categoria: { id: valores.categoriaId! },
    };

    const id = this.produtoEditandoId();
    const requisicao = id ? this.produtoService.atualizar(id, produto) : this.produtoService.criar(produto);

    this.salvando.set(true);
    requisicao.subscribe({
      next: (salvo) => {
        this.salvando.set(false);
        this.dialogProduto.set(false);
        this.sucesso(id ? `Produto "${salvo.nome}" atualizado.` : `Produto "${salvo.nome}" cadastrado.`);
        this.carregarProdutos();
      },
      error: (erro) => {
        this.salvando.set(false);
        this.erro(mensagemDeErro(erro, 'Não foi possível salvar o produto.'));
      },
    });
  }

  confirmarExclusao(produto: Produto): void {
    this.confirmationService.confirm({
      header: 'Excluir produto',
      message: `Deseja realmente excluir o produto "${produto.nome}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.excluirProduto(produto),
    });
  }

  private excluirProduto(produto: Produto): void {
    this.produtoService.excluir(produto.id!).subscribe({
      next: () => {
        this.sucesso(`Produto "${produto.nome}" excluído.`);
        this.carregarProdutos();
      },
      error: (erro) =>
        this.erro(
          mensagemDeErro(
            erro,
            'Não foi possível excluir o produto. Ele pode estar vinculado a uma venda; nesse caso, marque-o como inativo.',
          ),
        ),
    });
  }

  // ---------- Categoria ----------

  novaCategoria(): void {
    this.formCategoria.reset({ nome: '', descricao: '' });
    this.dialogCategoria.set(true);
  }

  salvarCategoria(): void {
    if (this.formCategoria.invalid) {
      this.formCategoria.markAllAsTouched();
      this.formCategoria.markAllAsDirty();
      this.aviso('Informe um nome de categoria com 2 a 100 caracteres.');
      return;
    }

    const valores = this.formCategoria.getRawValue();
    const categoria: Categoria = {
      nome: valores.nome!.trim(),
      descricao: valores.descricao?.trim() || null,
    };

    this.salvando.set(true);
    this.categoriaService.criar(categoria).subscribe({
      next: (salva) => {
        this.salvando.set(false);
        this.dialogCategoria.set(false);
        this.categorias.update((lista) => [...lista, salva]);
        // Se o cadastro de produto estiver aberto, já seleciona a categoria recém-criada
        if (this.dialogProduto()) {
          this.formProduto.controls.categoriaId.setValue(salva.id ?? null);
        }
        this.sucesso(`Categoria "${salva.nome}" cadastrada.`);
      },
      error: (erro) => {
        this.salvando.set(false);
        this.erro(mensagemDeErro(erro, 'Não foi possível salvar a categoria. Verifique se o nome já não existe.'));
      },
    });
  }

  /** Usado no template para mostrar mensagem de erro abaixo do campo */
  invalido(form: 'produto' | 'categoria', campo: string): boolean {
    const grupo: FormGroup = form === 'produto' ? this.formProduto : this.formCategoria;
    const controle = grupo.get(campo);
    return !!controle && controle.invalid && (controle.touched || controle.dirty);
  }

  // ---------- Mensagens ----------

  private sucesso(detalhe: string): void {
    this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: detalhe });
  }

  private aviso(detalhe: string): void {
    this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: detalhe });
  }

  private erro(detalhe: string): void {
    this.messageService.add({ severity: 'error', summary: 'Erro', detail: detalhe, life: 6000 });
  }
}
