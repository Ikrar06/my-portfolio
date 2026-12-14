import type { Page } from '@playwright/test'

/** The key that goes to the next control. In Safari, Tab stops only at fields; Option with it reaches links and buttons too. */
export const nextControl = (page: Page) => (page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab')
