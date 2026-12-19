import type { components } from '@/lib/api/schema'

export type Punch = components['schemas']['PunchView']

export const MY_PUNCHES_KEY = ['punches', 'mine'] as const
