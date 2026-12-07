import { describe, expect, it } from 'vitest'
import { t, type Lang } from './i18n'

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/
const LATIN_WORD = /[A-Za-z]{2,}/

function singleLanguage(lang: Lang, key: 'title' | 'subtitle' | 'meta') {
  const text = t(lang, key)
  if (lang === 'en') expect(text, key).not.toMatch(CJK)
  else expect(text, key).not.toMatch(LATIN_WORD)
  expect(text).not.toMatch(/[/／]./)
}

describe('titles stay in one language', () => {
  it('uses only English for the English heading', () => {
    singleLanguage('en', 'title')
    singleLanguage('en', 'subtitle')
    singleLanguage('en', 'meta')
    expect(t('en', 'title')).toBe('German Ludo')
  })

  it('uses only Traditional Chinese for the Chinese heading', () => {
    singleLanguage('zh-TW', 'title')
    singleLanguage('zh-TW', 'subtitle')
    singleLanguage('zh-TW', 'meta')
    expect(t('zh-TW', 'title')).toBe('德式飛行棋')
  })
})
