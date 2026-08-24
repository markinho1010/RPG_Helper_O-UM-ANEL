/**
 * O estado da mesa, com dois provedores para as duas aplicacoes.
 *
 * O Historiador roda com servidor: `ProvedorMesa` mantem tudo em sincronia por
 * WebSocket e reconecta sozinho se o servidor cair no meio da sessao.
 *
 * O app do jogador nao tem servidor nenhum: `ProvedorMesaLocal` guarda a mesma
 * estrutura no navegador. As telas nao percebem a diferenca — as duas expoem
 * `useMesa()` com a mesma forma, e o mesmo `aplicarLocal` faz a conta.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { mesaVazia } from './mesaVazia'
import { migrarPersonagem } from './migracoes'
import { ARMAS } from './regras'
import type {
  EstadoCombate,
  EstadoConselho,
  EstadoJornada,
  EstadoSociedade,
  Mesa,
  Personagem,
  RegistroRolagem,
} from './tipos'

type Acao =
  | { tipo: 'personagem'; personagem: Personagem }
  | { tipo: 'removerPersonagem'; id: string }
  | { tipo: 'combate'; combate: EstadoCombate }
  | { tipo: 'jornada'; jornada: EstadoJornada }
  | { tipo: 'conselho'; conselho: EstadoConselho }
  | { tipo: 'sociedade'; sociedade: EstadoSociedade }
  | { tipo: 'rolagem'; rolagem: RegistroRolagem }
  | { tipo: 'limparRolagens' }
  | { tipo: 'notas'; notas: string }
  | { tipo: 'nome'; nome: string }

interface Contexto {
  mesa: Mesa | null
  conectado: boolean
  /** Onde esta mesa vive. As telas usam isto para nao prometer sincronia que nao existe. */
  origem: 'servidor' | 'local'
  enviar: (acao: Acao) => void
}

const MesaContexto = createContext<Contexto>({
  mesa: null,
  conectado: false,
  origem: 'servidor',
  enviar: () => {},
})

export function ProvedorMesa({ children }: { children: ReactNode }) {
  const [mesa, setMesa] = useState<Mesa | null>(null)
  const [conectado, setConectado] = useState(false)
  const soquete = useRef<WebSocket | null>(null)
  const fila = useRef<Acao[]>([])

  useEffect(() => {
    let vivo = true
    let tentativa: ReturnType<typeof setTimeout> | undefined

    const conectar = () => {
      if (!vivo) return
      const protocolo = location.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(`${protocolo}//${location.host}/ws`)
      soquete.current = ws

      ws.onopen = () => {
        setConectado(true)
        // Reenvia o que foi editado enquanto a conexao estava caida.
        for (const acao of fila.current) ws.send(JSON.stringify(acao))
        fila.current = []
      }
      ws.onmessage = (evento) => {
        const dados = JSON.parse(evento.data)
        if (dados.tipo === 'mesa') setMesa(dados.mesa)
      }
      ws.onclose = () => {
        setConectado(false)
        soquete.current = null
        tentativa = setTimeout(conectar, 1500)
      }
      ws.onerror = () => ws.close()
    }

    conectar()
    return () => {
      vivo = false
      if (tentativa) clearTimeout(tentativa)
      soquete.current?.close()
    }
  }, [])

  const valor = useMemo<Contexto>(
    () => ({
      mesa,
      conectado,
      origem: 'servidor',
      enviar: (acao) => {
        // Aplica localmente na hora para a interface nao "engasgar" na latencia.
        setMesa((atual) => (atual ? aplicarLocal(atual, acao) : atual))
        const ws = soquete.current
        if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(acao))
        else fila.current.push(acao)
      },
    }),
    [mesa, conectado],
  )

  return <MesaContexto.Provider value={valor}>{children}</MesaContexto.Provider>
}

/** Onde a mesa do jogador fica guardada no navegador dele. */
export const CHAVE_LOCAL = 'oUmAnel:mesaLocal'

/**
 * Le a mesa do navegador. Um localStorage corrompido nao pode impedir o app de
 * abrir: nesse caso comeca vazio, e o jogador reimporta o arquivo dele.
 */
export function lerMesaLocal(): Mesa {
  try {
    const guardado = localStorage.getItem(CHAVE_LOCAL)
    if (!guardado) return mesaVazia()
    const bruta = { ...mesaVazia(), ...JSON.parse(guardado) }
    // A mesma migracao por onde passam as fichas importadas pelo Historiador.
    bruta.personagens = (bruta.personagens ?? []).map((p: unknown) => migrarPersonagem(p, ARMAS))
    return bruta
  } catch (erro) {
    console.error('Mesa local ilegível, começando vazia:', erro)
    return mesaVazia()
  }
}

/**
 * Provedor do app do jogador: sem rede, sem servidor. Guarda no navegador a
 * cada mudanca, porque nao ha outro lugar de onde recuperar a ficha.
 */
export function ProvedorMesaLocal({ children }: { children: ReactNode }) {
  const [mesa, setMesa] = useState<Mesa>(lerMesaLocal)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify(mesa))
    } catch (erro) {
      // Cota estourada ou navegador em modo privado: a ficha da sessao continua
      // valendo, mas o jogador precisa saber que ela nao vai sobreviver.
      console.error('Não foi possível guardar a ficha neste navegador:', erro)
    }
  }, [mesa])

  const valor = useMemo<Contexto>(
    () => ({
      mesa,
      conectado: true,
      origem: 'local',
      enviar: (acao) => setMesa((atual) => aplicarLocal(atual, acao)),
    }),
    [mesa],
  )

  return <MesaContexto.Provider value={valor}>{children}</MesaContexto.Provider>
}

function aplicarLocal(mesa: Mesa, acao: Acao): Mesa {
  switch (acao.tipo) {
    case 'personagem': {
      const existe = mesa.personagens.some((p) => p.id === acao.personagem.id)
      return {
        ...mesa,
        personagens: existe
          ? mesa.personagens.map((p) => (p.id === acao.personagem.id ? acao.personagem : p))
          : [...mesa.personagens, acao.personagem],
      }
    }
    case 'removerPersonagem':
      return { ...mesa, personagens: mesa.personagens.filter((p) => p.id !== acao.id) }
    case 'combate':
      return { ...mesa, combate: acao.combate }
    case 'jornada':
      return { ...mesa, jornada: acao.jornada }
    case 'conselho':
      return { ...mesa, conselho: acao.conselho }
    case 'sociedade':
      return { ...mesa, sociedade: acao.sociedade }
    case 'rolagem':
      return { ...mesa, rolagens: [acao.rolagem, ...mesa.rolagens].slice(0, 200) }
    case 'limparRolagens':
      return { ...mesa, rolagens: [] }
    case 'notas':
      return { ...mesa, notasHistoriador: acao.notas }
    case 'nome':
      return { ...mesa, nome: acao.nome }
  }
}

export function useMesa() {
  return useContext(MesaContexto)
}
