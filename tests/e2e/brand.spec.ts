import { expect, test } from '@playwright/test'

test('the brand review page is not part of a production build', async ({ request }) => {
  for (const path of ['/dev/brand', '/id/dev/brand']) expect((await request.get(path)).status(), path).toBe(404)
})
