import { WEATHER_API_KEY, WEATHER_ENDPOINT } from '../constants/config';

// 中文天气描述映射
const weatherDescMap: Record<string, string> = {
  'Clear': '晴朗',
  'Clouds': '多云',
  'Rain': '下雨',
  'Drizzle': '小雨',
  'Thunderstorm': '雷暴',
  'Snow': '下雪',
  'Mist': '薄雾',
  'Fog': '雾',
  'Haze': '霾',
};

export const fetchWeather = async (lat: number, lon: number): Promise<{ weatherDesc: string; temp: string; city: string }> => {
  try {
    const res = await fetch(`${WEATHER_ENDPOINT}?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric&lang=zh_cn`);
    if (res.ok) {
      const data = await res.json();
      const weatherMain = data.weather[0].main;
      const weatherDesc = weatherDescMap[weatherMain] || data.weather[0].description;
      return {
        weatherDesc: weatherDesc,
        temp: Math.round(data.main.temp).toString(),
        city: data.name,
      };
    }
    throw new Error('OpenWeather failed');
  } catch (e) {
    console.error('Weather API error:', e);
    return {
      weatherDesc: '晴朗',
      temp: '22',
      city: '北京',
    };
  }
};

export const fetchWeatherByIP = async (): Promise<{ weatherDesc: string; temp: string; city: string }> => {
  try {
    // 使用 IP-API 获取地理位置（免费，无需 HTTPS）
    console.log('[Weather] 开始获取IP位置...');
    const geoRes = await fetch('http://ip-api.com/json/?fields=status,country,city,lat,lon');
    const geoData = await geoRes.json();
    console.log('[Weather] IP位置结果:', geoData);

    if (geoData.status !== 'success') {
      throw new Error('IP geolocation failed');
    }

    return await fetchWeather(geoData.lat, geoData.lon);
  } catch (e) {
    console.error('Geolocation error:', e);
    return {
      weatherDesc: '多云',
      temp: '20',
      city: '上海',
    };
  }
};
