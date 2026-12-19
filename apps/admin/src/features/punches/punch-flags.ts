import type { Punch } from './queries'

export type PunchFlag = NonNullable<Punch['flags']>[number]

export const punchFlagLabels: Record<PunchFlag, { short: string; description: string }> = {
  OUTSIDE_GEOFENCE: {
    short: 'Fora da cerca',
    description: 'A posição informada estava fora do raio do local de trabalho.',
  },
  NO_ASSIGNMENT: {
    short: 'Sem vínculo',
    description: 'O funcionário não tinha local de trabalho vigente na data.',
  },
  NO_LOCATION: {
    short: 'Sem localização',
    description: 'A permissão foi negada ou o GPS não respondeu a tempo.',
  },
  LOW_ACCURACY: {
    short: 'Baixa precisão',
    description: 'A precisão informada pelo aparelho era superior a 100 m.',
  },
  MOCK_LOCATION: {
    short: 'GPS simulado',
    description: 'O sistema operacional indicou localização simulada.',
  },
  UNVERIFIED_DEVICE: {
    short: 'Aparelho não confirmado',
    description: 'O aparelho ainda aguardava a confirmação do administrador.',
  },
  CLOCK_DIVERGENCE: {
    short: 'Relógio divergente',
    description: 'O horário do aparelho diferia mais de 5 minutos do horário oficial.',
  },
  CLOCK_UNTRUSTED: {
    short: 'Horário sem referência',
    description: 'A marcação offline não tinha referência de horário do servidor.',
  },
  OFFLINE: {
    short: 'Offline',
    description: 'A marcação foi feita sem conexão e enviada depois.',
  },
  INVALID_SIGNATURE: {
    short: 'Assinatura inválida',
    description: 'A assinatura não confere com a chave do aparelho vinculado.',
  },
  NEW_DEVICE: {
    short: 'Aparelho novo',
    description: 'Aparelho vinculado há menos de 7 dias em substituição a outro.',
  },
  IMPROBABLE_TRAVEL: {
    short: 'Deslocamento incompatível',
    description: 'Mais de 2 km desde a marcação anterior, em velocidade acima de 150 km/h.',
  },
}
