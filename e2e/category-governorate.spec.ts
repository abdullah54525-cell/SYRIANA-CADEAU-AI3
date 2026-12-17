import { test, expect } from '@playwright/test';

const release = `e2e-${Date.now()}`;

async function openCleanHome(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto(`/?release=${release}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'هدّيتك توصل' })).toBeVisible();
}

test.describe('التنقل من القسم إلى المحافظة', () => {
  test('يحفظ قسم المطاعم بعد اختيار دمشق ويفتح شاشة المتاجر', async ({ page }) => {
    await openCleanHome(page);

    await page.locator('button').filter({ hasText: 'مطاعم' }).first().click();
    await page.locator('button').filter({ hasText: 'دمشق' }).first().click();

    await expect(page.getByRole('heading', { name: 'أقسام الهدايا والمتاجر في دمشق' })).toBeVisible();
    await expect(page.getByText('المطاعم والكافيهات في دمشق فارغ حالياً')).toBeVisible();
    await expect(page.getByText('المطاعمالوجبات السريعةالمأكولات الشرقية والغربيةالكافيهاتالمشروبات والحلويات')).toBeVisible();
    await expect(page.getByText('متاجر ومستودعات معتمدة داخل محافظة دمشق')).toBeVisible();
  });

  test('يعزل النتائج عند الانتقال من دمشق إلى حلب مع اختيار قسم الإلكترونيات', async ({ page }) => {
    await openCleanHome(page);

    await page.locator('button').filter({ hasText: 'إلكترونيات' }).first().click();
    await page.locator('button').filter({ hasText: 'حلب' }).first().click();

    await expect(page.getByRole('heading', { name: 'أقسام الهدايا والمتاجر في حلب' })).toBeVisible();
    await expect(page.getByText('الإلكترونيات والاتصالات في حلب فارغ حالياً')).toBeVisible();
    await expect(page.getByText('متاجر ومستودعات معتمدة داخل محافظة حلب')).toBeVisible();
    await expect(page.getByText('الإلكترونيات والاتصالات').first()).toBeVisible();
    await expect(page.getByText('الإلكترونيات والاتصالات في دمشق فارغ حالياً')).toHaveCount(0);
  });
});
