/**
 * As ilustracoes de Culturas e Patronos.
 *
 * Nenhuma delas vai para o controle de versao: as dos Patronos saem do PDF do
 * livro por scripts/extrair_patronos.py, e as das Culturas sao postas a mao em
 * public/culturas/. Entao a tela nao pode contar com elas — quem clonar o
 * repositorio, ou nao rodar o extrator, tem que ver a ficha funcionando do
 * mesmo jeito, sem imagem quebrada e sem buraco no layout.
 *
 * `Retrato` some por conta propria quando o arquivo nao existe.
 */
import { useState } from 'react'
import './retrato.css'

/**
 * Cada Cultura aponta para o arquivo que o dono da mesa pos em public/culturas/.
 * Os nomes vem de fora, entao ficam escritos aqui em vez de derivados do id.
 */
const CULTURAS: Record<string, string> = {
  anoes: 'anoes_do_povo_de_durin.jpg',
  bardeses: 'bardeses.jpg',
  elfos: 'elfos_de_lindon.jpg',
  hobbits: 'hobbits_do_condado_melhorada.jpg',
  bree: 'homens_de_bri_melhorada.jpg',
  patrulheiros: 'patrulheiros_do_norte.jpg',
}

export function imagemDaCultura(id: string): string | null {
  const arquivo = CULTURAS[id]
  return arquivo ? `./culturas/${arquivo}` : null
}

/** Os retratos saem do extrator com o proprio id como nome. */
export function imagemDoPatrono(id: string): string {
  return `./patronos/${id}.jpg`
}

export default function Retrato({
  src,
  alt,
  className = '',
  proporcao = '3 / 4',
}: {
  src: string | null
  alt: string
  className?: string
  /** A moldura fica com esta proporção, e a imagem preenche cortando o excesso. */
  proporcao?: string
}) {
  const [falhou, setFalhou] = useState(false)

  // Sem arquivo, nada e desenhado — nem a moldura vazia.
  if (!src || falhou) return null

  return (
    <span className={`retrato ${className}`} style={{ aspectRatio: proporcao }}>
      <img src={src} alt={alt} loading="lazy" onError={() => setFalhou(true)} />
    </span>
  )
}
