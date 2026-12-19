import { groupByDay } from './group-by-day'
import type { Punch } from './queries'

const punch = (id: string, localDateTime: string): Punch => ({ id, localDateTime })

describe('groupByDay', () => {
  it('groups punches by local day, newest day first, keeping their order', () => {
    const today = new Date(2026, 11, 17, 9, 0, 0)

    const days = groupByDay(
      [
        punch('d', '2026-12-17T07:58:00'),
        punch('c', '2026-12-16T17:03:00'),
        punch('b', '2026-12-16T12:01:00'),
        punch('a', '2026-12-14T08:00:00'),
      ],
      today,
    )

    expect(days.map((day) => [day.label, day.punches.map((item) => item.id)])).toEqual([
      ['Hoje', ['d']],
      ['Ontem', ['c', 'b']],
      ['Segunda-feira, 14 de dezembro', ['a']],
    ])
  })
})
