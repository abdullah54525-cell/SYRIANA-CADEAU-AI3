import fs from 'node:fs';
import assert from 'node:assert/strict';

const catalog = fs.readFileSync('src/data/catalog.ts', 'utf8');
const home = fs.readFileSync('src/components/SyrianRedesignedHome.tsx', 'utf8');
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

console.log('Catalog checks passed: 14 Syrian governorates, no legacy location override, and correct shoes/watches category mapping.');
