import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZiweiChart } from '../src/core/ziwei.js';

const sampleSolarInput = {
  name: '示例甲',
  gender: '女',
  calendarType: 'solar',
  birthDate: '1992-05-17',
  birthTime: '09:30',
  birthplace: '上海',
  timezone: 'Asia/Shanghai'
};

test('buildZiweiChart creates a mature-engine twelve-palace chart with key Zi Wei fields', () => {
  const chart = buildZiweiChart({
    ...sampleSolarInput
  });

  assert.equal(chart.profile.name, '示例甲');
  assert.equal(chart.profile.gender, '女');
  assert.equal(chart.engine.provider, '@ziweijs/core');
  assert.equal(chart.engine.status, 'active');
  assert.equal(chart.engine.capabilities.trueSolarTime, 'supported');
  assert.equal(chart.engine.capabilities.lateZiHour, 'supported');
  assert.equal(chart.engine.capabilities.leapMonth, 'supported');
  assert.equal(chart.engine.capabilities.fourTransformations, 'supported');
  assert.equal(chart.engine.capabilities.majorPeriods, 'supported');
  assert.equal(chart.palaces.length, 12);
  assert.ok(chart.lifePalace.branch);
  assert.ok(chart.bodyPalace.branch);
  assert.ok(chart.majorStars.length >= 14);
  assert.ok(chart.palaces.some((palace) => palace.stars.includes('紫微')));
  assert.ok(chart.palaces.some((palace) => palace.starDetails?.some((star) => star.name === '紫微' && star.category === 'major')));
  assert.ok(chart.fourTransformations.length >= 1);
  assert.ok(chart.periods.major.length >= 1);
  assert.match(chart.uncertaintyNotes.join('\n'), /节气|真太阳时|流派|历法/);
});

test('buildZiweiChart converts solar date with @ziweijs/core', () => {
  const chart = buildZiweiChart({
    ...sampleSolarInput,
    name: '历法样例',
    gender: '男'
  });

  assert.equal(chart.calendar.estimatedLunarYear, 1992);
  assert.equal(chart.calendar.estimatedLunarMonth, 4);
  assert.equal(chart.calendar.estimatedLunarDay, 15);
  assert.equal(chart.calendar.conversionMethod, '@ziweijs/core bySolar');
  assert.equal(chart.calendar.timeBranch, '巳');
});

test('buildZiweiChart uses @ziweijs/core lunisolar path for lunar input', () => {
  const chart = buildZiweiChart({
    name: '农历样例',
    gender: '男',
    calendarType: 'lunar',
    birthDate: '1992-04-15',
    birthTime: '09:30',
    birthplace: '上海',
    timezone: 'Asia/Shanghai'
  });

  assert.equal(chart.engine.provider, '@ziweijs/core');
  assert.equal(chart.engine.status, 'active');
  assert.equal(chart.calendar.conversionMethod, '@ziweijs/core byLunisolar');
  assert.equal(chart.calendar.estimatedLunarYear, 1992);
  assert.equal(chart.calendar.estimatedLunarMonth, 4);
  assert.equal(chart.calendar.estimatedLunarDay, 15);
  assert.equal(chart.palaces.length, 12);
});

test('buildZiweiChart respects explicit UTC timezone offset', () => {
  const chart = buildZiweiChart({
    ...sampleSolarInput,
    timezone: 'UTC',
    longitude: '0'
  });

  assert.equal(chart.profile.timezoneOffset, 0);
  assert.equal(chart.engine.status, 'active');
});

test('buildZiweiChart falls back to the local prototype when the mature engine fails', () => {
  const chart = buildZiweiChart(sampleSolarInput, {
    engine: {
      bySolar() {
        throw new Error('mature engine unavailable');
      }
    }
  });

  assert.equal(chart.engine.provider, 'local-prototype');
  assert.equal(chart.engine.status, 'fallback');
  assert.match(chart.engine.fallbackReason, /mature engine unavailable/);
  assert.equal(chart.palaces.length, 12);
  assert.ok(chart.palaces.some((palace) => palace.stars.includes('紫微')));
  assert.match(chart.uncertaintyNotes.join('\n'), /成熟排盘引擎调用失败|原型/);
});
