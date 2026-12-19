import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { useAppStore } from '../store/useAppStore'

const initialState = useAppStore.getState()

beforeEach(() => {
  window.localStorage.clear()
  useAppStore.setState({ ...initialState, authToken: '', refreshToken: '', language: 'fa', theme: 'system', user: null, toast: null })
})

afterEach(() => cleanup())

// jsdom has no layout, so scrolling an element is a no-op that only moves scrollTop.
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo(this: Element, options?: ScrollToOptions | number) {
    if (typeof options === 'object' && options.top !== undefined) this.scrollTop = options.top
  } as Element['scrollTo']
}
