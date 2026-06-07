import { Solar } from 'lunar-typescript';
import { ziwei as matureZiwei } from '@ziweijs/core';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const PALACE_NAMES = ['命宫', '兄弟宫', '夫妻宫', '子女宫', '财帛宫', '疾厄宫', '迁移宫', '仆役宫', '官禄宫', '田宅宫', '福德宫', '父母宫'];
const MAJOR_STARS = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'];
const SUPPORT_STARS = ['左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '擎羊', '陀罗', '火星', '铃星', '地空', '地劫'];
const FIVE_ELEMENT_BUREAUS = ['水二局', '木三局', '金四局', '土五局', '火六局'];
const MATURE_ENGINE_PROVIDER = '@ziweijs/core';
const DEFAULT_TIMEZONE_OFFSET = 8;
const DEFAULT_ENGINE_CAPABILITIES = {
  solarInput: 'supported',
  lunisolarInput: 'supported',
  trueSolarTime: 'supported',
  lateZiHour: 'supported',
  leapMonth: 'supported',
  fourTransformations: 'supported',
  majorPeriods: 'supported'
};
const CITY_LONGITUDES = [
  ['北京', 116.4074],
  ['上海', 121.4737],
  ['广州', 113.2644],
  ['深圳', 114.0579],
  ['杭州', 120.1551],
  ['南京', 118.7969],
  ['苏州', 120.5853],
  ['武汉', 114.3055],
  ['成都', 104.0665],
  ['重庆', 106.5516],
  ['西安', 108.9398],
  ['天津', 117.2009],
  ['香港', 114.1694],
  ['台北', 121.5654]
];
const TOPICS = {
  命宫: '自我气质、处事方式和人生主轴',
  兄弟宫: '手足、同辈、合作互助',
  夫妻宫: '亲密关系、伴侣互动和关系模式',
  子女宫: '子女缘分、学生下属和创造力',
  财帛宫: '金钱观、收入方式和资源调度',
  疾厄宫: '体质倾向、压力反应和生活节律',
  迁移宫: '外出发展、环境变化和社交场域',
  仆役宫: '朋友、团队、客户和人际支持',
  官禄宫: '事业路径、职责角色和成就方式',
  田宅宫: '家庭资产、居住环境和安全感',
  福德宫: '精神满足、兴趣偏好和内在恢复力',
  父母宫: '长辈缘分、制度资源和早年支持'
};

export function buildZiweiChart(input, options = {}) {
  const profile = normalizeInput(input);
  const birth = parseBirth(profile.birthDate, profile.birthTime, profile);
  const engine = options.engine || matureZiwei;

  try {
    return buildMatureZiweiChart(profile, birth, engine);
  } catch (error) {
    return buildPrototypeZiweiChartFromProfile(profile, birth, {
      fallbackReason: error instanceof Error ? error.message : String(error)
    });
  }
}

export function buildPrototypeZiweiChart(input, options = {}) {
  const profile = normalizeInput(input);
  const birth = parseBirth(profile.birthDate, profile.birthTime, profile);
  return buildPrototypeZiweiChartFromProfile(profile, birth, options);
}

function buildMatureZiweiChart(profile, birth, engine) {
  const lunar = estimateLunar(profile);
  const timeBranchIndex = getTimeBranchIndex(profile.birthTime);
  const method = profile.calendarType === 'lunar' ? 'byLunisolar' : 'bySolar';
  const astrolabe = method === 'byLunisolar'
    ? callMatureLunisolar(engine, profile, lunar, timeBranchIndex)
    : callMatureSolar(engine, profile, birth);

  if (!Array.isArray(astrolabe?.palaces) || astrolabe.palaces.length !== 12) {
    throw new Error('成熟排盘引擎未返回完整十二宫');
  }

  const yearStemIndex = STEMS.indexOf(astrolabe.birthYearStem);
  const yearBranchIndex = BRANCHES.indexOf(astrolabe.birthYearBranch);
  const bodyIndex = mod(2 + lunar.month - 1 + timeBranchIndex, 12);
  const palaces = astrolabe.palaces.map((palace) => normalizeMaturePalace(palace, astrolabe, bodyIndex));
  const lifePalace = palaces.find((palace) => palace.isLifePalace) || palaces.find((palace) => palace.name === '命宫');
  const bodyPalace = palaces.find((palace) => palace.isBodyPalace) || lifePalace;
  const fourTransformations = collectFourTransformations(palaces);

  return {
    profile,
    engine: {
      provider: MATURE_ENGINE_PROVIDER,
      version: astrolabe._version || '0.3.0',
      status: 'active',
      method,
      capabilities: { ...DEFAULT_ENGINE_CAPABILITIES },
      notes: [
        '默认采用成熟库排盘输出，并保留本地原型降级路径。',
        '真太阳时仅在输入启用 useTrueSolarTime 且有经度时参与计算。'
      ]
    },
    calendar: {
      inputCalendarType: profile.calendarType,
      estimatedSolar: profile.calendarType === 'solar' ? profile.birthDate : normalizeSolarDateText(astrolabe.solarDate),
      solarDateText: normalizeSolarDateText(astrolabe.solarDate),
      solarDateByTrueText: normalizeSolarDateText(astrolabe.solarDateByTrue),
      estimatedLunarYear: lunar.year,
      estimatedLunarMonth: lunar.month,
      estimatedLunarDay: lunar.day,
      lunisolarDateText: astrolabe.lunisolarDate,
      conversionMethod: `${MATURE_ENGINE_PROVIDER} ${method}`,
      yearGanzhi: yearStemIndex >= 0 && yearBranchIndex >= 0
        ? `${STEMS[yearStemIndex]}${BRANCHES[yearBranchIndex]}`
        : `${astrolabe.birthYearStem || ''}${astrolabe.birthYearBranch || ''}`,
      timeBranch: normalizeHourBranch(astrolabe.hour, timeBranchIndex),
      timeRange: astrolabe.hourRange,
      fiveElementBureau: astrolabe.fiveElementName
    },
    lifePalace,
    bodyPalace,
    palaces,
    majorStars: MAJOR_STARS,
    supportStars: SUPPORT_STARS,
    fourTransformations,
    periods: {
      direction: astrolabe.horoscopeDirection,
      major: palaces.map((palace) => ({
        palaceName: palace.name,
        branch: palace.branch,
        range: palace.horoscopeRanges || null
      })),
      horoscope: normalizeHoroscope(astrolabe.horoscope)
    },
    uncertaintyNotes: buildMatureUncertaintyNotes(profile, astrolabe)
  };
}

function buildPrototypeZiweiChartFromProfile(profile, birth, options = {}) {
  const lunar = estimateLunar(profile);
  const timeBranchIndex = getTimeBranchIndex(profile.birthTime);
  const lifeIndex = mod(2 + lunar.month - 1 - timeBranchIndex, 12);
  const bodyIndex = mod(2 + lunar.month - 1 + timeBranchIndex, 12);
  const yearStemIndex = mod(lunar.year - 4, 10);
  const yearBranchIndex = mod(lunar.year - 4, 12);
  const bureauIndex = mod(lifeIndex + yearStemIndex, FIVE_ELEMENT_BUREAUS.length);
  const ziweiIndex = mod(lunar.day + bureauIndex * 2 - 1, 12);
  const palaces = buildPalaces(lifeIndex, bodyIndex, ziweiIndex, yearStemIndex);

  return {
    profile,
    engine: {
      provider: options.fallbackReason ? 'local-prototype' : 'local-prototype',
      version: '0.1.0',
      status: options.fallbackReason ? 'fallback' : 'active',
      fallbackReason: options.fallbackReason,
      capabilities: {
        solarInput: 'partial',
        lunisolarInput: 'manual',
        trueSolarTime: 'not-implemented',
        lateZiHour: 'prototype',
        leapMonth: 'manual-review',
        fourTransformations: 'not-implemented',
        majorPeriods: 'not-implemented'
      }
    },
    calendar: {
      inputCalendarType: profile.calendarType,
      estimatedSolar: profile.birthDate,
      estimatedLunarYear: lunar.year,
      estimatedLunarMonth: lunar.month,
      estimatedLunarDay: lunar.day,
      conversionMethod: lunar.conversionMethod,
      yearGanzhi: `${STEMS[yearStemIndex]}${BRANCHES[yearBranchIndex]}`,
      timeBranch: BRANCHES[timeBranchIndex],
      fiveElementBureau: FIVE_ELEMENT_BUREAUS[bureauIndex]
    },
    lifePalace: palaces.find((palace) => palace.name === '命宫'),
    bodyPalace: palaces.find((palace) => palace.isBodyPalace),
    palaces,
    majorStars: MAJOR_STARS,
    supportStars: SUPPORT_STARS,
    fourTransformations: [],
    periods: {
      direction: null,
      major: [],
      horoscope: []
    },
    uncertaintyNotes: [
      ...(options.fallbackReason ? [`成熟排盘引擎调用失败，当前已回落为本地原型：${options.fallbackReason}`] : []),
      '阳历输入使用本地 lunar-typescript 转换为农历；农历输入按用户填写值处理，闰月需人工复核。',
      '命盘安星为本地可解释原型规则，尚未覆盖各流派完整四化、大限、流年和飞星体系。',
      '出生地只记录为来源信息，尚未计算真太阳时；跨时区、夏令时、节气和子初换日边界需人工复核。',
      '紫微斗数不同流派在安星、四化、身宫和辅曜取法上存在差异，本报告按项目规则库口径输出。',
      '若生日接近子时、节气或农历月交界，命宫和星曜位置可能出现变化。'
    ]
  };
}

function normalizeInput(input) {
  const required = ['birthDate', 'birthTime', 'gender'];
  for (const field of required) {
    if (!input[field]) {
      throw new Error(`缺少必填字段: ${field}`);
    }
  }
  return {
    name: input.name || '未命名用户',
    gender: input.gender,
    calendarType: input.calendarType || 'solar',
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    birthplace: input.birthplace || '未填写',
    timezone: input.timezone || 'Asia/Shanghai',
    timezoneOffset: normalizeTimezoneOffset(input.timezoneOffset, input.timezone),
    longitude: normalizeLongitude(input.longitude, input.birthplace),
    useTrueSolarTime: Boolean(input.useTrueSolarTime),
    isLeapMonth: Boolean(input.isLeapMonth)
  };
}

function parseBirth(dateText, timeText, profile) {
  const time = timeText.length === 5 ? `${timeText}:00` : timeText;
  const date = new Date(`${dateText}T${time}${formatTimezoneOffset(profile.timezoneOffset)}`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`出生日期或时间格式无效: ${dateText} ${timeText}`);
  }
  return { date };
}

function estimateLunar(profile) {
  const { year, month, day } = parseDateParts(profile.birthDate);
  if (profile.calendarType === 'lunar') {
    return {
      year,
      month,
      day,
      isLeapMonth: profile.isLeapMonth,
      conversionMethod: profile.isLeapMonth ? 'user-lunar-input-leap-month' : 'user-lunar-input'
    };
  }
  const [hourText, minuteText = '0'] = profile.birthTime.split(':');
  const solar = Solar.fromYmdHms(year, month, day, Number(hourText), Number(minuteText), 0);
  const lunar = solar.getLunar();
  return {
    year: lunar.getYear(),
    month: Math.abs(lunar.getMonth()),
    day: lunar.getDay(),
    conversionMethod: 'lunar-typescript'
  };
}

function parseDateParts(dateText) {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateText || ''));
  if (!match) {
    throw new Error(`出生日期格式无效: ${dateText}`);
  }
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`出生日期格式无效: ${dateText}`);
  }
  return { year, month, day };
}

function normalizeTimezoneOffset(inputOffset, timezone) {
  if (inputOffset !== undefined && inputOffset !== null && inputOffset !== '') {
    const parsed = Number(inputOffset);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  const text = String(timezone || '').trim();
  if (/^(UTC|GMT|Z)$/i.test(text)) {
    return 0;
  }
  if (/Asia\/Shanghai|Asia\/Hong_Kong|Asia\/Taipei|UTC\+?8|GMT\+?8|北京时间/.test(text)) {
    return 8;
  }
  const match = /(?:UTC|GMT)?([+-]\d{1,2})(?::?(\d{2}))?/.exec(text);
  if (match) {
    const hours = Number(match[1]);
    const minutes = Number(match[2] || 0) / 60;
    return hours < 0 ? hours - minutes : hours + minutes;
  }
  return DEFAULT_TIMEZONE_OFFSET;
}

function normalizeLongitude(inputLongitude, birthplace) {
  if (inputLongitude !== undefined && inputLongitude !== null && inputLongitude !== '') {
    const parsed = Number(inputLongitude);
    if (Number.isFinite(parsed) && parsed >= -180 && parsed <= 180) {
      return parsed;
    }
  }

  const place = String(birthplace || '');
  const match = CITY_LONGITUDES.find(([city]) => place.includes(city));
  return match?.[1];
}

function formatTimezoneOffset(offset) {
  const normalized = Number.isFinite(offset) ? offset : DEFAULT_TIMEZONE_OFFSET;
  const sign = normalized >= 0 ? '+' : '-';
  const absolute = Math.abs(normalized);
  const hours = Math.floor(absolute);
  const minutes = Math.round((absolute - hours) * 60);
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function normalizeEngineGender(gender) {
  const text = String(gender || '').trim().toLowerCase();
  if (text === '女' || text === 'female' || text === 'f') {
    return 'FEMALE';
  }
  return 'MALE';
}

function normalizePalaceName(name) {
  if (name === '交友') {
    return '仆役宫';
  }
  if (String(name || '').endsWith('宫')) {
    return name;
  }
  return `${name}宫`;
}

function normalizeSolarDateText(text) {
  const value = String(text || '').trim();
  const match = /^(\d{4}-\d{2})-(\d{2})(.*)$/.exec(value);
  if (match && match[2] !== '00') {
    return `${match[1]}-${match[2]}${match[3] || ''}`;
  }
  return '';
}

function normalizeHourBranch(hourText, fallbackIndex) {
  const branch = BRANCHES.find((item) => String(hourText || '').includes(item));
  return branch || BRANCHES[fallbackIndex];
}

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

function callMatureSolar(engine, profile, birth) {
  if (typeof engine?.bySolar !== 'function') {
    throw new Error('成熟排盘引擎缺少 bySolar 方法');
  }
  return engine.bySolar({
    name: profile.name,
    gender: normalizeEngineGender(profile.gender),
    date: birth.date,
    language: 'zh-CN',
    longitude: profile.longitude,
    timezoneOffset: profile.timezoneOffset,
    useTrueSolarTime: profile.useTrueSolarTime && Number.isFinite(profile.longitude)
  });
}

function callMatureLunisolar(engine, profile, lunar, timeBranchIndex) {
  if (typeof engine?.byLunisolar !== 'function') {
    throw new Error('成熟排盘引擎缺少 byLunisolar 方法');
  }
  if (lunar.isLeapMonth) {
    throw new Error('@ziweijs/core byLunisolar 暂未在项目适配层暴露闰月入参，请改用阳历或人工复核');
  }
  return engine.byLunisolar({
    name: profile.name,
    gender: normalizeEngineGender(profile.gender),
    date: `${lunar.year}-${lunar.month}-${lunar.day}-${timeBranchIndex}`,
    language: 'zh-CN'
  });
}

function normalizeMaturePalace(palace, astrolabe, bodyIndex) {
  const name = normalizePalaceName(palace.name);
  const branchIndex = BRANCHES.indexOf(palace.branch);
  const starDetails = [
    ...(palace.majorStars || []).map((star) => normalizeMatureStar(star, 'major')),
    ...(palace.minorStars || []).map((star) => normalizeMatureStar(star, 'minor'))
  ];
  const stars = unique(starDetails.map((star) => star.name));

  return {
    name,
    originalName: palace.name,
    branch: palace.branch,
    branchIndex,
    palaceKey: palace.key,
    stem: palace.stem,
    isLifePalace: name === '命宫' || palace.branch === astrolabe.mainPalaceBranch,
    isBodyPalace: branchIndex === bodyIndex,
    isLaiYin: Boolean(palace.isLaiYin),
    topic: TOPICS[name] || '本宫主题需结合蒸馏规则库复核',
    stars,
    starDetails,
    horoscopeRanges: palace.horoscopeRanges,
    interpretationHint: buildPalaceHint(name, stars)
  };
}

function normalizeMatureStar(star, category) {
  const selfTransformations = Object.entries(star.ST || [])
    .map(([type, transformation]) => ({
      type,
      key: transformation?.key,
      name: transformation?.name
    }))
    .filter((transformation) => transformation.name);
  return {
    key: star.key,
    name: star.name,
    abbrName: star.abbrName,
    category: star.type || category,
    galaxy: star.galaxy,
    birthYearTransformation: star.YT ? {
      key: star.YT.key,
      name: star.YT.name
    } : null,
    selfTransformations
  };
}

function collectFourTransformations(palaces) {
  const items = [];
  for (const palace of palaces) {
    for (const star of palace.starDetails || []) {
      if (star.birthYearTransformation) {
        items.push({
          type: '生年四化',
          palaceName: palace.name,
          branch: palace.branch,
          star: star.name,
          transformation: star.birthYearTransformation.name,
          key: star.birthYearTransformation.key
        });
      }
      for (const item of star.selfTransformations || []) {
        if (!item.name) continue;
        items.push({
          type: '自化',
          selfType: item.type,
          palaceName: palace.name,
          branch: palace.branch,
          star: star.name,
          transformation: item.name,
          key: item.key
        });
      }
    }
  }
  return items;
}

function normalizeHoroscope(horoscope) {
  if (!Array.isArray(horoscope?.palaces)) {
    return [];
  }
  return horoscope.palaces.map((palace) => ({
    palaceName: palace.palaceName,
    age: palace.age,
    yearly: palace.yearly,
    yearlyText: palace.yearlyText
  }));
}

function buildMatureUncertaintyNotes(profile, astrolabe) {
  return [
    `当前排盘优先使用 ${MATURE_ENGINE_PROVIDER} ${astrolabe._version || '0.3.0'}，但该库和本项目适配层仍需结合流派口径做人工校勘。`,
    profile.useTrueSolarTime
      ? '本次已启用真太阳时参数；若出生地经度不准确，时辰和宫位仍需复核。'
      : '本次未启用真太阳时修正；若出生地经度、跨时区或夏令时重要，建议补充经度后复核。',
    '晚子时、节气分界、闰月和农历月交界存在流派差异；接近边界的出生时间不宜做绝对判断。',
    '四化、大限和流年信息已从成熟库抽取为结构化字段，但解读仍按传统文化与娱乐参考口径输出。',
    '紫微斗数不同流派在安星、身宫、辅曜和飞星取法上存在差异，本报告会保留不确定性说明。'
  ];
}

function getTimeBranchIndex(timeText) {
  const [hourText, minuteText = '0'] = timeText.split(':');
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`出生时间格式无效: ${timeText}`);
  }
  if (hour === 23 || hour === 0) {
    return 0;
  }
  return Math.floor((hour + 1) / 2);
}

function buildPalaces(lifeIndex, bodyIndex, ziweiIndex, yearStemIndex) {
  const starMap = new Map();
  MAJOR_STARS.forEach((star, index) => {
    pushStar(starMap, mod(ziweiIndex + index * 2 + (index > 6 ? 1 : 0), 12), star);
  });
  SUPPORT_STARS.forEach((star, index) => {
    pushStar(starMap, mod(yearStemIndex + index * 3, 12), star);
  });

  return BRANCHES.map((branch, branchIndex) => {
    const palaceOffset = mod(branchIndex - lifeIndex, 12);
    const name = PALACE_NAMES[palaceOffset];
    const stars = starMap.get(branchIndex) || [];
    return {
      name,
      branch,
      branchIndex,
      isLifePalace: branchIndex === lifeIndex,
      isBodyPalace: branchIndex === bodyIndex,
      topic: TOPICS[name],
      stars,
      interpretationHint: buildPalaceHint(name, stars)
    };
  });
}

function buildPalaceHint(name, stars) {
  const starText = stars.length ? stars.join('、') : '无十四主星坐守';
  return `${name}主看${TOPICS[name]}，本宫星曜为${starText}。`;
}

function pushStar(map, index, star) {
  if (!map.has(index)) {
    map.set(index, []);
  }
  map.get(index).push(star);
}

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}
