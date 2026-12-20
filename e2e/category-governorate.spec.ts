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
  test('يُظهر قائمة المدن عمودياً ويُبرز مدينة المركز بعد اختيار المحافظة', async ({ page }) => {
    await openCleanHome(page);

    await page.locator('button').filter({ hasText: 'دمشق' }).first().click();

    const citySelector = page.locator('#governorate-city-selector');
    await expect(citySelector).toBeVisible();
    await expect(citySelector.getByRole('heading', { name: 'اختر مدينة التوصيل' })).toBeVisible();
    await expect(citySelector.locator('button[aria-pressed="true"]')).toHaveCount(1);
    await expect(citySelector.locator('button[aria-pressed="true"]')).toContainText('دمشق');
  });

  test('يحفظ قسم المطاعم بعد اختيار دمشق ويفتح شاشة المتاجر', async ({ page }) => {
    await openCleanHome(page);

    await page.locator('button').filter({ hasText: 'مطاعم' }).first().click();
    await page.locator('button').filter({ hasText: 'دمشق' }).first().click();

    await expect(page.getByRole('heading', { name: 'أقسام الهدايا والمتاجر في دمشق' })).toBeVisible();
    await expect(page.getByText('المطاعم والكافيهات في دمشق فارغ حالياً')).toBeVisible();
    await expect(page.getByText('الأقسام الفرعية التابعة للقسم الرئيسي:')).toHaveCount(0);
    await expect(page.getByText('متاجر ومستودعات معتمدة داخل محافظة دمشق')).toBeVisible();
    await expect(page.getByText('لا توجد متاجر منشورة في هذه المنطقة.')).toBeVisible();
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
