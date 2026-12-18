import { SYRIAN_GOVERNORATES } from '../data/catalog';
import type { Governorate, Language } from '../types';

function normalize(value: string): string {
  return value.normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

export function getDefaultDeliveryCity(governorateId: string): string | null {
  const governorate = SYRIAN_GOVERNORATES.find((entry) => entry.id === governorateId);
  if (!governorate) return null;
  return governorate.cities.length === 0 ? governorate.name.ar : null;
}

export function canonicalDeliveryCity(governorateId: string, city: string | null | undefined, configuredCities?: Governorate['cities']): string | null {
  if (!city?.trim()) return null;
  const governorate = SYRIAN_GOVERNORATES.find((entry) => entry.id === governorateId);
  if (!governorate && !configuredCities) return null;
  const cities = configuredCities?.length ? configuredCities : governorate?.cities.length ? governorate.cities : governorate ? [governorate.name] : [];
  const requested = normalize(city);
  return cities.find((entry) => normalize(entry.ar) === requested || normalize(entry.en) === requested)?.en ?? null;
}

export function deliveryCityLabel(
  governorateId: string,
  city: string | null | undefined,
  language: Language,
  configuredCities?: Governorate['cities']
): string | null {
  if (!city?.trim()) return null;
  const governorate = SYRIAN_GOVERNORATES.find((entry) => entry.id === governorateId);
  if (!governorate && !configuredCities) return null;
  const cities = configuredCities?.length ? configuredCities : governorate?.cities.length ? governorate.cities : governorate ? [governorate.name] : [];
  const requested = normalize(city);
  return cities.find((entry) => normalize(entry.ar) === requested || normalize(entry.en) === requested)?.[language] ?? null;
}

export function isDeliveryCityMatch(
  governorateId: string,
  deliveryCity: string | null | undefined,
  storeCity: string | null | undefined,
  configuredCities?: Governorate['cities']
): boolean {
  const deliveryKey = canonicalDeliveryCity(governorateId, deliveryCity, configuredCities);
  const storeKey = canonicalDeliveryCity(governorateId, storeCity, configuredCities);
  return Boolean(deliveryKey && storeKey && deliveryKey === storeKey);
}
