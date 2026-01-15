// API服务 - 处理汇率和股票数据

// 汇率API配置
const EXCHANGE_RATE_API = 'https://api.exchangerate-api.com/v4/latest';

// Alpha Vantage API配置 (需要免费API key)
// 用户可以在 https://www.alphavantage.co/support/#api-key 免费获取API key
const ALPHA_VANTAGE_API = 'https://www.alphavantage.co/query';

// 动态获取API密钥
function getAlphaVantageKey() {
  return localStorage.getItem('alphaVantageKey') || 'demo';
}

// 数据缓存
const dataCache = {
  sp500: null,
  sp500Timestamp: null,
  cacheDuration: 24 * 60 * 60 * 1000 // 24小时缓存
};

/**
 * 获取实时汇率
 * @param {string} baseCurrency - 基础货币 (默认: USD)
 * @returns {Promise<Object>} 汇率数据
 */
export async function getExchangeRates(baseCurrency = 'USD') {
  try {
    const response = await fetch(`${EXCHANGE_RATE_API}/${baseCurrency}`);
    if (!response.ok) throw new Error('获取汇率失败');
    const data = await response.json();
    return {
      base: data.base,
      date: data.date,
      rates: data.rates
    };
  } catch (error) {
    console.error('汇率API错误:', error);
    throw error;
  }
}

/**
 * 货币转换
 * @param {number} amount - 金额
 * @param {string} from - 源货币
 * @param {string} to - 目标货币
 * @returns {Promise<number>} 转换后的金额
 */
export async function convertCurrency(amount, from, to) {
  try {
    const data = await getExchangeRates(from);
    const rate = data.rates[to];
    if (!rate) throw new Error(`不支持的货币: ${to}`);
    return amount * rate;
  } catch (error) {
    console.error('货币转换错误:', error);
    throw error;
  }
}

/**
 * 设置Alpha Vantage API Key
 * @param {string} apiKey - API密钥
 */
export function setAlphaVantageKey(apiKey) {
  localStorage.setItem('alphaVantageKey', apiKey);
  // 清除缓存，强制重新获取数据
  dataCache.sp500 = null;
  dataCache.sp500Timestamp = null;
  console.log('API密钥已保存:', apiKey);
}

/**
 * 获取标普500历史数据
 * @param {string} symbol - 股票代码 (默认: SPY - 标普500 ETF)
 * @param {string} interval - 时间间隔 (daily, weekly, monthly)
 * @param {boolean} forceRefresh - 强制刷新缓存
 * @returns {Promise<Array>} 历史数据数组
 */
export async function getSP500HistoricalData(symbol = 'SPY', interval = 'monthly', forceRefresh = false) {
  try {
    // 检查缓存
    const now = Date.now();
    if (!forceRefresh && dataCache.sp500 && dataCache.sp500Timestamp &&
        (now - dataCache.sp500Timestamp < dataCache.cacheDuration)) {
      console.log('使用缓存的标普500数据');
      return dataCache.sp500;
    }

    const functionMap = {
      daily: 'TIME_SERIES_DAILY',
      weekly: 'TIME_SERIES_WEEKLY',
      monthly: 'TIME_SERIES_MONTHLY'
    };

    const func = functionMap[interval] || 'TIME_SERIES_MONTHLY';
    const apiKey = getAlphaVantageKey();
    const url = `${ALPHA_VANTAGE_API}?function=${func}&symbol=${symbol}&apikey=${apiKey}`;

    console.log('正在获取标普500数据');
    console.log('API密钥:', apiKey === 'demo' ? 'demo (演示密钥)' : apiKey.substring(0, 4) + '****');
    console.log('请求URL:', url);

    const response = await fetch(url);
    console.log('HTTP状态:', response.status, response.statusText);

    if (!response.ok) {
      console.error('API响应错误:', response.status, response.statusText);
      throw new Error(`获取股票数据失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('API返回数据结构:', Object.keys(data));

    // 检查API限制
    if (data.Note && data.Note.includes('API call frequency')) {
      console.error('API调用频率超限:', data.Note);
      throw new Error('API调用频率超限，请稍后再试。免费密钥每分钟限制5次调用。');
    }

    if (data.Information) {
      console.error('API信息:', data.Information);
      throw new Error('API密钥无效或已过期，请设置有效的API密钥');
    }

    if (data['Error Message']) {
      console.error('API错误:', data['Error Message']);
      throw new Error(`API错误: ${data['Error Message']}`);
    }

    // 解析数据
    const timeSeriesKey = Object.keys(data).find(key => key.includes('Time Series'));
    if (!timeSeriesKey) {
      console.error('未找到时间序列数据，API返回:', data);
      throw new Error('数据格式错误，未找到时间序列数据');
    }

    console.log('找到时间序列数据:', timeSeriesKey);

    const timeSeries = data[timeSeriesKey];
    const historicalData = Object.entries(timeSeries).map(([date, values]) => ({
      date,
      open: parseFloat(values['1. open']),
      high: parseFloat(values['2. high']),
      low: parseFloat(values['3. low']),
      close: parseFloat(values['4. close']),
      volume: parseInt(values['5. volume'])
    }));

    // 按日期排序 (从旧到新)
    const sortedData = historicalData.reverse();

    // 缓存数据
    dataCache.sp500 = sortedData;
    dataCache.sp500Timestamp = now;

    return sortedData;
  } catch (error) {
    console.error('股票数据API错误:', error);
    throw error;
  }
}

/**
 * 计算标普500的年化收益率
 * @param {Array} historicalData - 历史数据
 * @param {number} years - 年数
 * @returns {number} 年化收益率 (百分比)
 */
export function calculateAnnualizedReturn(historicalData, years) {
  if (!historicalData || historicalData.length < 2) return 0;

  const startPrice = historicalData[0].close;
  const endPrice = historicalData[historicalData.length - 1].close;

  // 计算总收益率
  const totalReturn = (endPrice - startPrice) / startPrice;

  // 计算年化收益率
  const annualizedReturn = (Math.pow(1 + totalReturn, 1 / years) - 1) * 100;

  return annualizedReturn;
}

/**
 * 获取标普500的月度收益率数据
 * @param {Array} historicalData - 历史数据
 * @returns {Array} 月度收益率数组
 */
export function getMonthlyReturns(historicalData) {
  const returns = [];
  for (let i = 1; i < historicalData.length; i++) {
    const prevClose = historicalData[i - 1].close;
    const currentClose = historicalData[i].close;
    const monthlyReturn = (currentClose - prevClose) / prevClose;
    returns.push({
      date: historicalData[i].date,
      return: monthlyReturn
    });
  }
  return returns;
}
