import { describe, expect, it } from 'vitest'

import { ideasAround } from '../wishes'

describe('what a chest is worth', () => {
  const names = (euros: number, reached: boolean) =>
    ideasAround(euros * 100)
      .filter((idea) => idea.reached === reached)
      .map(({ name }) => name)

  it('shows what one could buy already, and what comes next', () => {
    expect(names(137, true)).toEqual(['Très grand Lego', 'Trottinette'])
    expect(names(137, false)).toEqual(['Vélo', "Console d'occasion"])
    // Just enough is enough
    expect(names(150, true)).toEqual(["Console d'occasion", 'Très grand Lego'])
  })

  it('still shows four of them with nothing, or with more than everything', () => {
    expect(names(0, true)).toEqual([])
    expect(names(0, false)).toEqual(['Skateboard', 'Jeu de société', 'BD', 'Manga'])
    expect(names(5000, true)).toHaveLength(4)
    expect(names(5000, false)).toEqual([])
  })
})
