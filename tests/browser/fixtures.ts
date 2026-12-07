import { test as base, expect } from '@playwright/test';
import type {Page} from '@playwright/test';
export { expect };
export type {Page} from '@playwright/test';
export async function acceptScalePicker(page:Page) {
  await page.addLocatorHandler(page.getByRole('dialog',{name:'Выберите значимые шкалы'}),async () => {
    await page.getByRole('dialog').getByRole('button',{name:'Продолжить'}).click();
  });
}
// Existing scenarios accept the initial selection; picker behavior has its own tests.
export const test = base.extend({
  page: async ({page},use) => {
    await acceptScalePicker(page);
    await use(page);
  }
});
