import fs from 'node:fs';
import assert from 'node:assert/strict';

const catalog = fs.readFileSync('src/data/catalog.ts', 'utf8');
const home = fs.readFileSync('src/components/SyrianRedesignedHome.tsx', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
const governoratesBlock = catalog.match(/export const SYRIAN_GOVERNORATES: Governorate\[\] = \[([\s\S]*?)\n\];/);
assert.ok(governoratesBlock, 'The canonical Syrian governorates list must exist.');

const ids = [...governoratesBlock[1].matchAll(/\bid: '([^']+)'/g)].map((match) => match[1]);
const expectedIds = [
  'damascus', 'rif-dimashq', 'aleppo', 'homs', 'hama', 'latakia', 'tartus',
  'idlib', 'daraa', 'as-suwayda', 'quneitra', 'deir-ez-zor', 'raqqa', 'al-hasakah',
];
assert.deepEqual([...ids].sort(), [...expectedIds].sort(), 'The storefront must contain exactly the 14 canonical Syrian governorates.');

const getGovernorates = catalog.match(/export function getSyrianGovernorates\(\): Governorate\[\] \{([\s\S]*?)\n\}/);
assert.ok(getGovernorates, 'The governorate accessor must exist.');
assert.doesNotMatch(getGovernorates[1], /localStorage\.(getItem|setItem)|JSON\.parse/, 'Legacy localStorage data must not override the canonical governorate list.');
assert.match(getGovernorates[1], /return SYRIAN_GOVERNORATES;/, 'The accessor must return the canonical governorates.');

assert.match(catalog, /shoes: `\$\{LOCAL_ASSET\}category_shoes\.svg`/, 'Shoes must use dedicated shoes artwork.');
const watchCard = catalog.match(/id: 'gallery-watches-luxury',[\s\S]*?startingPriceUSD: \d+,/);
assert.ok(watchCard && /category: 'gift_stores'/.test(watchCard[0]), 'Watches belong to the Gifts category.');
assert.match(home, /id: 'shoes',[^\n]*image: PROD_IMAGES\.shoes/, 'The homepage shoes tile must use shoes artwork.');
assert.match(home, /id: 'watches',[^\n]*category: 'gift_stores'/, 'The homepage watches tile must route to Gifts.');

assert.match(app, /const nextGovernorate = configuredGovernorates\.find/, 'Changing governorates must use the live configured city list.');
assert.match(app, /availableCities\[0\]\.ar/, 'A stale or removed city selection must fall back to a valid city.');
assert.match(fs.readFileSync('src/utils/deliveryArea.ts', 'utf8'), /configuredCities\?: Governorate\['cities'\]/, 'City matching must support owner-configured city lists.');
assert.match(home, /platformCatalog\?\.customCategories/, 'Owner-created custom categories must be rendered on the customer homepage.');
assert.match(home, /platformCatalog\?\.hiddenCategoryIds/, 'Hidden categories must not be shown on the customer homepage.');
assert.match(home, /aria-pressed=\{isSelected\}/, 'The selected governorate must expose a persistent selected state.');
assert.match(home, /aria-pressed=\{active\}/, 'The selected city must expose a persistent selected state.');

console.log('Catalog checks passed: 14 Syrian governorates, dynamic city selection, visible custom categories, category visibility, and destination highlights.');
