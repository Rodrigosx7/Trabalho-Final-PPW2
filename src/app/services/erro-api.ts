import { HttpErrorResponse } from '@angular/common/http';

/**
 * Transforma o erro devolvido pelo backend em uma mensagem legível.
 * Erros de validação do Spring (400) trazem a lista em `errors[].defaultMessage`.
 */
export function mensagemDeErro(erro: unknown, padrao: string): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) {
      return 'Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 8085.';
    }
    const erros = erro.error?.errors;
    if (Array.isArray(erros) && erros.length > 0) {
      return erros.map((e: { defaultMessage?: string }) => e.defaultMessage).join(' ');
    }
  }
  return padrao;
}
