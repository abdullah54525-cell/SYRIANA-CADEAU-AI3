const DEFAULT_CITY_ALIASES = {
  damascus: [{ ar: 'دمشق', en: 'Damascus' }],
  'rif-dimashq': [
    { ar: 'جرمانا', en: 'Jaramana' }, { ar: 'دوما', en: 'Douma' },
    { ar: 'الزبداني وبلودان', en: 'Zabadani & Bloudan' }, { ar: 'التل', en: 'Al-Tall' },
    { ar: 'يبرود والنبك', en: 'Yabroud & Al-Nabk' }, { ar: 'قطنا', en: 'Qatana' }
  ],
  aleppo: [
    { ar: 'مدينة حلب (المركز)', en: 'Aleppo City Center' }, { ar: 'الباب', en: 'Al-Bab' },
    { ar: 'منبج', en: 'Manbij' }, { ar: 'أعزاز', en: 'Azaz' }, { ar: 'عفرين', en: 'Afrin' }, { ar: 'السفيرة', en: 'Al-Safira' }
  ],
  homs: [
    { ar: 'مدينة حمص (المركز)', en: 'Homs City Center' }, { ar: 'الرستن', en: 'Al-Rastan' },
    { ar: 'تلبيسة', en: 'Talbiseh' }, { ar: 'تدمر', en: 'Palmyra (Tadmur)' },
    { ar: 'السخنة', en: 'Al-Sukhnah' }, { ar: 'القصير', en: 'Al-Qusayr' }, { ar: 'تلكلخ', en: 'Talkalakh' }
  ],
  hama: [
    { ar: 'مدينة حماة (المركز)', en: 'Hama City Center' }, { ar: 'السلمية', en: 'Salamiyah' },
    { ar: 'مصياف', en: 'Masyaf' }, { ar: 'محردة', en: 'Mhardeh' }, { ar: 'السقيلبية', en: 'Al-Suqaylabiyah' }
  ],
  latakia: [
    { ar: 'مدينة اللاذقية (المركز)', en: 'Latakia City Center' }, { ar: 'جبلة', en: 'Jableh' },
    { ar: 'القرداحة', en: 'Qardaha' }, { ar: 'الحفة', en: 'Al-Haffah' }, { ar: 'كسب', en: 'Kasab' }
  ],
  tartus: [
    { ar: 'مدينة طرطوس (المركز)', en: 'Tartus City Center' }, { ar: 'بانياس', en: 'Baniyas' },
    { ar: 'صافيتا', en: 'Safita' }, { ar: 'الدريكيش', en: 'Dreikish' }, { ar: 'الشيخ بدر', en: 'Al-Shaykh Badr' }
  ],
  idlib: [
    { ar: 'مدينة إدلب (المركز)', en: 'Idlib City Center' }, { ar: 'أريحا', en: 'Ariha' },
    { ar: 'جسر الشغور', en: 'Jisr al-Shughur' }, { ar: 'معرة النعمان', en: 'Maarat al-Numan' }, { ar: 'سراقب', en: 'Saraqib' }
  ],
  'deir-ez-zor': [
    { ar: 'مدينة دير الزور (المركز)', en: 'Deir ez-Zor City Center' },
    { ar: 'الميادين', en: 'Al-Mayadin' }, { ar: 'البوكمال', en: 'Al-Bukamal' }
  ],
  raqqa: [
    { ar: 'مدينة الرقة (المركز)', en: 'Raqqa City Center' },
    { ar: 'الطبقة', en: 'Al-Tabqa' }, { ar: 'تل أبيض', en: 'Tell Abyad' }
  ],
  'al-hasakah': [
    { ar: 'مدينة الحسكة (المركز)', en: 'Hasakah City Center' },
    { ar: 'القامشلي', en: 'Qamishli' }, { ar: 'المالكية', en: 'Al-Malikiyah' }, { ar: 'رأس العين', en: 'Ras al-Ayn' }
  ],
  daraa: [
    { ar: 'مدينة درعا (المركز)', en: 'Daraa City Center' }, { ar: 'إزرع', en: 'Izraa' },
    { ar: 'الصنمين', en: 'Al-Sanamayn' }, { ar: 'نوى', en: 'Nawa' }, { ar: 'بصرى الشام', en: 'Bosra' }
  ],
  'as-suwayda': [
    { ar: 'مدينة السويداء (المركز)', en: 'As-Suwayda City Center' },
    { ar: 'شهبا', en: 'Shahba' }, { ar: 'صلخد', en: 'Salkhad' }
  ],
  quneitra: [
    { ar: 'خان أرنبة', en: 'Khan Arnabah' }, { ar: 'مدينة البعث', en: 'Al-Baath City' }
  ]
};

const normalize = (value) => String(value || '').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g, ' ');

export function canonicalCity(governorateId, city, configuredCities = {}) {
  const requested = normalize(city);
  if (!requested) return null;
  const defaults = DEFAULT_CITY_ALIASES[governorateId] || [];
  const custom = Array.isArray(configuredCities?.[governorateId]) ? configuredCities[governorateId] : [];
  const aliases = [...defaults, ...custom.filter((entry) => entry && typeof entry === 'object')];
  const found = aliases.find((entry) => normalize(entry.ar) === requested || normalize(entry.en) === requested);
  return found ? normalize(found.en) : null;
}
