/**
 * Salvar e abrir arquivos pelo navegador.
 *
 * Fica separado de nucleo/ficha.ts de proposito: la e so formato e validacao,
 * que os testes rodam no Node. Aqui e o que precisa de DOM.
 */
import type { Personagem } from '../nucleo/tipos'
import { montarArquivo, nomeDoArquivo } from '../nucleo/ficha'

/** Entrega o arquivo de fichas para o jogador salvar onde quiser. */
export function baixarFichas(personagens: Personagem[], origem?: string): void {
  const conteudo = JSON.stringify(montarArquivo(personagens, origem), null, 2)
  const endereco = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }))

  const ligacao = document.createElement('a')
  ligacao.href = endereco
  ligacao.download = nomeDoArquivo(personagens)
  document.body.appendChild(ligacao)
  ligacao.click()
  ligacao.remove()

  // Sem isto o blob fica na memoria ate a aba fechar.
  setTimeout(() => URL.revokeObjectURL(endereco), 1000)
}

/** Quanto tempo faz, em palavras, para o Historiador saber se a cópia é recente. */
export function haQuantoTempo(iso: string | null): string | null {
  if (!iso) return null
  const quando = new Date(iso)
  if (Number.isNaN(quando.getTime())) return null

  const minutos = Math.round((Date.now() - quando.getTime()) / 60000)
  if (minutos < 0) return 'com data no futuro'
  if (minutos < 1) return 'agora há pouco'
  if (minutos < 60) return `há ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `há ${horas}h`
  const dias = Math.round(horas / 24)
  return dias === 1 ? 'ontem' : `há ${dias} dias`
}
