import { describe, expect, it } from 'vitest'
import { CHAPTERS, chapterXp, chaptersBetween, storyProgress } from './story'

describe('jornada', () => {
  it('começa no primeiro capítulo', () => {
    const p = storyProgress(0)
    expect(p.unlocked).toBe(1)
    expect(p.current.n).toBe(1)
    expect(p.next?.n).toBe(2)
  })

  it('libera capítulos pelo XP e nunca volta', () => {
    let prev = 0
    for (let xp = 0; xp <= chapterXp(CHAPTERS.at(-1)!) + 500; xp += 37) {
      const { unlocked, progress } = storyProgress(xp)
      expect(unlocked).toBeGreaterThanOrEqual(prev)
      expect(progress).toBeGreaterThanOrEqual(0)
      expect(progress).toBeLessThanOrEqual(1)
      prev = unlocked
    }
    expect(prev).toBe(CHAPTERS.length)
  })

  it('capítulos têm níveis crescentes e numeração contínua', () => {
    CHAPTERS.forEach((c, i) => {
      expect(c.n).toBe(i + 1)
      if (i) expect(c.level).toBeGreaterThan(CHAPTERS[i - 1].level)
    })
  })

  it('identifica capítulos liberados numa subida de nível', () => {
    expect(chaptersBetween(1, 2).map((c) => c.n)).toEqual([2])
    expect(chaptersBetween(8, 9)).toEqual([])
    expect(chaptersBetween(4, 7).map((c) => c.n)).toEqual([5, 6, 7])
  })
})
