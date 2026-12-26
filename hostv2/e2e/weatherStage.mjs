// A rain forecast for the event day, staged by route interception; shared by the specs that need the weather alert on screen.
import { dateIn } from './fixtures.mjs';

export const stageWeather = async (page, iso = dateIn(2)) => {
  const noon = new Date(iso + 'T12:00:00');
  const hourly = [];
  for (let h = 8; h < 22; h++) {
    const t = new Date(iso + 'T00:00:00'); t.setHours(h);
    hourly.push({ dt: Math.floor(t.getTime() / 1000), pop: h >= 14 && h < 18 ? 0.85 : 0.1, weather: [{ main: h >= 14 && h < 18 ? 'Rain' : 'Clouds' }] });
  }
  await page.route('**/api/weather/geocode**', r => r.fulfill({ json: { result: { lat: 39.11, lon: -76.55 } } }));
  await page.route('**/api/weather/onecall**', r => r.fulfill({ json: {
    timezone_offset: -noon.getTimezoneOffset() * 60,
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0.8, weather: [{ main: 'Rain', description: 'heavy rain', icon: '10d' }], temp: { min: 62, max: 74 } }],
    hourly,
  } }));
};
