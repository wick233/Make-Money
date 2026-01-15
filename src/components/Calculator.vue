<template>
  <div class="calculator-container">
    <!-- 顶部标题栏 -->
    <div class="header-section">
      <h1 class="main-title">投资复利计算器</h1>
    </div>

    <!-- 主内容区 -->
    <div class="content-wrapper">
      <!-- 输入参数区域 -->
      <el-card class="input-card">
        <el-form label-position="top" class="calculator-form">
          <div class="form-grid">
            <el-form-item label="初始本金">
              <el-input-number
                v-model="formData.principal"
                :min="0"
                :step="10000"
                :controls="false"
                class="full-width"
              >
                <template #suffix>元</template>
              </el-input-number>
            </el-form-item>
            <el-form-item label="每月投资">
              <el-input-number
                v-model="formData.monthlyAdd"
                :min="0"
                :step="500"
                :controls="false"
                class="full-width"
              >
                <template #suffix>元</template>
              </el-input-number>
            </el-form-item>
            <el-form-item label="年化收益率">
              <el-input-number
                v-model="formData.annualRate"
                :min="0"
                :max="100"
                :step="0.5"
                :controls="false"
                class="full-width"
              >
                <template #suffix>%</template>
              </el-input-number>
            </el-form-item>
            <el-form-item label="投资年限">
              <el-input-number
                v-model="formData.years"
                :min="1"
                :max="30"
                :controls="false"
                class="full-width"
              >
                <template #suffix>年</template>
              </el-input-number>
            </el-form-item>
          </div>

          <!-- 高级选项 - 折叠区域 -->
          <div class="advanced-toggle" @click="showAdvanced = !showAdvanced">
            <span>高级选项</span>
            <span class="toggle-arrow">{{ showAdvanced ? '▼' : '▶' }}</span>
          </div>

          <el-collapse-transition>
            <div v-show="showAdvanced" class="form-grid advanced-grid">
              <el-form-item label="货币类型">
                <el-select v-model="formData.currency" class="full-width">
                  <el-option
                    v-for="curr in currencies"
                    :key="curr.code"
                    :label="`${curr.name} (${curr.symbol})`"
                    :value="curr.code"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="目标金额">
                <el-input-number
                  v-model="formData.targetAmount"
                  :min="0"
                  :step="100000"
                  :controls="false"
                  class="full-width"
                  placeholder="可选"
                >
                  <template #suffix>元</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="定投断供年份">
                <el-input-number
                  v-model="formData.stopInvestYear"
                  :min="0"
                  :max="formData.years"
                  :controls="false"
                  class="full-width"
                >
                  <template #suffix>年</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="资本利得税率">
                <el-input-number
                  v-model="formData.taxRate"
                  :min="0"
                  :max="100"
                  :step="1"
                  :controls="false"
                  class="full-width"
                >
                  <template #suffix>%</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="定投年增长率">
                <el-input-number
                  v-model="formData.annualGrowthRate"
                  :min="0"
                  :max="100"
                  :step="1"
                  :controls="false"
                  class="full-width"
                >
                  <template #suffix>%</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="标普500数据">
                <el-switch v-model="formData.useSP500Data" />
              </el-form-item>
              <el-form-item label="蒙特卡洛模拟">
                <el-switch v-model="formData.enableMonteCarlo" />
              </el-form-item>
            </div>
          </el-collapse-transition>
        </el-form>
      </el-card>

      <!-- 统计卡片横向排列 -->
      <div class="stats-section">
        <div class="stat-card">
          <div class="stat-label">{{ formData.taxRate > 0 ? '税前资产' : '最终资产' }}</div>
          <div class="stat-value primary">{{ formatCurrency(finalAmount) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">累计投入</div>
          <div class="stat-value">{{ formatCurrency(totalInvested) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">收益金额</div>
          <div class="stat-value success">{{ formatCurrency(totalProfit) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">收益率</div>
          <div class="stat-value">{{ profitRate }}%</div>
        </div>
        <div v-if="formData.taxRate > 0" class="stat-card">
          <div class="stat-label">应缴税款</div>
          <div class="stat-value warning">{{ formatCurrency(taxAmount) }}</div>
        </div>
        <div v-if="formData.taxRate > 0" class="stat-card">
          <div class="stat-label">税后资产</div>
          <div class="stat-value info">{{ formatCurrency(afterTaxAmount) }}</div>
        </div>
      </div>

      <!-- 图表区域 -->
      <el-card class="chart-card">
        <div class="chart-header">
          <div class="chart-tabs">
            <div
              v-for="tab in chartTabs"
              :key="tab.key"
              :class="['chart-tab', { active: activeChart === tab.key }]"
              @click="activeChart = tab.key"
            >
              {{ tab.label }}
            </div>
          </div>
        </div>
        <div class="chart-content">
          <div v-show="activeChart === 'trend'" ref="trendChartRef" class="chart-canvas"></div>
          <div v-show="activeChart === 'pie'" ref="pieChartRef" class="chart-canvas"></div>
          <div v-show="activeChart === 'bar'" ref="barChartRef" class="chart-canvas"></div>
        </div>
      </el-card>

      <!-- 数据明细 -->
      <el-card class="table-card">
        <div class="table-header">
          <h3 class="table-title">收益明细</h3>
          <div class="table-actions">
            <el-radio-group v-model="viewMode" size="small">
              <el-radio-button label="monthly">按月</el-radio-button>
              <el-radio-button label="yearly">按年</el-radio-button>
            </el-radio-group>
            <el-button type="primary" @click="exportData" size="small">
              导出数据
            </el-button>
          </div>
        </div>
        <el-table
          :data="displayTableData"
          stripe
          style="width: 100%"
          max-height="400"
          class="data-table"
        >
          <el-table-column prop="period" :label="viewMode === 'monthly' ? '月份' : '年份'" width="120" fixed />
          <el-table-column label="月投入" v-if="viewMode === 'monthly'" width="110">
            <template #default="scope">{{ formatCurrency(scope.row.monthlyInvest || 0) }}</template>
          </el-table-column>
          <el-table-column label="月利息" v-if="viewMode === 'monthly'" width="110">
            <template #default="scope">
              <span class="profit-text">{{ formatCurrency(scope.row.monthlyInterest || 0) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="累计投入" width="130">
            <template #default="scope">{{ formatCurrency(scope.row.totalInvest) }}</template>
          </el-table-column>
          <el-table-column label="累计利息" width="130">
            <template #default="scope">
              <span class="profit-text">{{ formatCurrency(scope.row.totalInterest) }}</span>
            </template>
          </el-table-column>
          <el-table-column :label="viewMode === 'monthly' ? '月末总资产' : '年末总资产'" min-width="140">
            <template #default="scope">
              <span class="total-text">{{ formatCurrency(scope.row.totalAmount) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <!-- API密钥配置对话框 -->
    <el-dialog
      v-model="showApiKeyDialog"
      title="配置Alpha Vantage API密钥"
      width="500px"
    >
      <div style="margin-bottom: 16px;">
        <p style="margin-bottom: 12px; color: #666; font-size: 14px;">
          要使用真实的标普500历史数据，您需要一个免费的Alpha Vantage API密钥。
        </p>
        <p style="margin-bottom: 12px; color: #666; font-size: 14px;">
          1. 访问 <a href="https://www.alphavantage.co/support/#api-key" target="_blank" style="color: #409eff;">Alpha Vantage</a> 获取免费API密钥<br>
          2. 将API密钥粘贴到下方输入框<br>
          3. 点击保存
        </p>
        <el-input
          v-model="apiKeyInput"
          placeholder="请输入您的API密钥"
          clearable
        />
      </div>
      <template #footer>
        <el-button @click="showApiKeyDialog = false">取消</el-button>
        <el-button type="primary" @click="saveApiKey">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import { ElMessage } from 'element-plus';
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue';
import { getExchangeRates, convertCurrency, getSP500HistoricalData, setAlphaVantageKey, getMonthlyReturns } from '../services/api.js';

// 状态管理
const showAdvanced = ref(false);

const formData = reactive({
  principal: 100000,
  monthlyAdd: 5000,
  annualRate: 10,
  years: 5,
  targetAmount: 0,
  currency: 'CNY', // 当前选择的货币
  stopInvestYear: 0, // 定投断供年份 (0表示不断供)
  taxRate: 0, // 税率 (百分比)
  annualGrowthRate: 0, // 定投年增长率 (百分比)
  enableMonteCarlo: false, // 是否启用蒙特卡洛模拟
  useSP500Data: false // 是否使用标普500历史数据
});

// 图表引用
const trendChartRef = ref(null);
const pieChartRef = ref(null);
const barChartRef = ref(null);
const gaugeChartRef = ref(null);

let trendChart = null;
let pieChart = null;
let barChart = null;
let gaugeChart = null;

const viewMode = ref('monthly');
const activeChart = ref('trend');

const chartTabs = [
  { key: 'trend', label: '趋势分析' },
  { key: 'pie', label: '构成占比' },
  { key: 'bar', label: '年度对比' }
];

// 货币配置
const currencies = [
  { code: 'CNY', name: '人民币', symbol: '¥' },
  { code: 'USD', name: '美元', symbol: '$' },
  { code: 'EUR', name: '欧元', symbol: '€' },
  { code: 'GBP', name: '英镑', symbol: '£' },
  { code: 'JPY', name: '日元', symbol: '¥' },
  { code: 'HKD', name: '港币', symbol: 'HK$' }
];

const exchangeRates = ref({});
const baseCurrency = ref('CNY'); // 基础货币为人民币
const isLoadingRates = ref(false);
const ratesLastUpdated = ref(null);

// 标普500数据状态
const sp500Data = ref(null);
const isLoadingSP500 = ref(false);
const sp500Error = ref(null);
const showApiKeyDialog = ref(false);
const apiKeyInput = ref('');

const currentCurrencySymbol = computed(() => {
  const currency = currencies.find(c => c.code === formData.currency);
  return currency ? currency.symbol : '¥';
});

// 获取实时汇率
const fetchExchangeRates = async () => {
  isLoadingRates.value = true;
  try {
    const rates = await getExchangeRates(baseCurrency.value);
    exchangeRates.value = rates.rates;
    ratesLastUpdated.value = new Date();
    ElMessage.success('汇率更新成功');
  } catch (error) {
    console.error('获取汇率失败:', error);
    ElMessage.warning('汇率获取失败，使用默认汇率');
    // 使用默认汇率
    exchangeRates.value = {
      CNY: 1,
      USD: 0.14,
      EUR: 0.13,
      GBP: 0.11,
      JPY: 21.5,
      HKD: 1.09
    };
  } finally {
    isLoadingRates.value = false;
  }
};

// 获取标普500历史数据
const fetchSP500Data = async () => {
  isLoadingSP500.value = true;
  sp500Error.value = null;
  try {
    console.log('开始获取标普500数据...');
    const data = await getSP500HistoricalData('SPY', 'monthly');
    sp500Data.value = data;
    console.log('标普500数据加载成功，共', data.length, '条记录');
    ElMessage.success(`标普500数据加载成功（${data.length}条记录）`);
  } catch (error) {
    console.error('获取标普500数据失败:', error);
    sp500Error.value = error.message;
    ElMessage.error(`标普500数据加载失败: ${error.message}`);
    // 如果是API密钥问题，提示用户设置
    if (error.message.includes('API密钥') || error.message.includes('API调用频率') || error.message.includes('无效')) {
      setTimeout(() => {
        showApiKeyDialog.value = true;
      }, 500);
    }
  } finally {
    isLoadingSP500.value = false;
  }
};

// 设置API密钥
const saveApiKey = () => {
  if (apiKeyInput.value.trim()) {
    setAlphaVantageKey(apiKeyInput.value.trim());
    ElMessage.success('API密钥已保存');
    showApiKeyDialog.value = false;
    // 重新获取数据
    if (formData.useSP500Data) {
      fetchSP500Data();
    }
  } else {
    ElMessage.warning('请输入有效的API密钥');
  }
};

// 货币转换函数
const convertAmount = (amount, fromCurrency = 'CNY', toCurrency = null) => {
  const target = toCurrency || formData.currency;
  if (fromCurrency === target) return amount;

  if (!exchangeRates.value || Object.keys(exchangeRates.value).length === 0) {
    return amount;
  }

  // 转换逻辑: amount (fromCurrency) -> baseCurrency -> target
  const toBase = fromCurrency === baseCurrency.value ? amount : amount / (exchangeRates.value[fromCurrency] || 1);
  const toTarget = target === baseCurrency.value ? toBase : toBase * (exchangeRates.value[target] || 1);

  return toTarget;
};

// 计算每月明细数据
const calculateMonthlyData = () => {
  const data = [];
  let currentAmount = formData.principal;
  let totalInvest = formData.principal;
  const monthlyRate = formData.annualRate / 100 / 12;
  let currentMonthlyAdd = formData.monthlyAdd;

  for (let year = 1; year <= formData.years; year++) {
    // 如果启用了动态阶梯定投,每年增加定投额
    if (year > 1 && formData.annualGrowthRate > 0) {
      currentMonthlyAdd = currentMonthlyAdd * (1 + formData.annualGrowthRate / 100);
    }

    for (let month = 1; month <= 12; month++) {
      // 检查是否在定投断供期之后
      const shouldInvest = formData.stopInvestYear === 0 || year <= formData.stopInvestYear;
      const monthlyInvest = shouldInvest ? currentMonthlyAdd : 0;

      // 先加入每月投资
      currentAmount += monthlyInvest;
      totalInvest += monthlyInvest;

      // 计算本月利息
      const monthlyInterest = Math.round(currentAmount * monthlyRate);

      // 加上利息
      currentAmount += monthlyInterest;

      data.push({
        year,
        month,
        period: `${year}年${month}月`,
        monthlyInvest: Math.round(monthlyInvest),
        monthlyInterest: monthlyInterest,
        totalAmount: Math.round(currentAmount),
        totalInvest: Math.round(totalInvest),
        totalInterest: Math.round(currentAmount - totalInvest)
      });
    }
  }

  // 如果启用了税收,计算税后收益
  if (formData.taxRate > 0) {
    const lastItem = data[data.length - 1];
    const profit = lastItem.totalInterest;
    const tax = Math.round(profit * formData.taxRate / 100);
    const afterTaxAmount = lastItem.totalAmount - tax;

    // 添加税后数据标记
    data.forEach(item => {
      item.tax = 0;
    });
    data[data.length - 1].tax = tax;
    data[data.length - 1].afterTaxAmount = afterTaxAmount;
  }

  return data;
};

// 蒙特卡洛模拟 - 生成随机收益率路径
const runMonteCarloSimulation = (numSimulations = 100) => {
  const simulations = [];
  const annualRate = formData.annualRate / 100;
  const volatility = 0.15; // 假设年波动率为15%

  for (let sim = 0; sim < numSimulations; sim++) {
    const data = [];
    let currentAmount = formData.principal;
    let totalInvest = formData.principal;
    let currentMonthlyAdd = formData.monthlyAdd;

    for (let year = 1; year <= formData.years; year++) {
      if (year > 1 && formData.annualGrowthRate > 0) {
        currentMonthlyAdd = currentMonthlyAdd * (1 + formData.annualGrowthRate / 100);
      }

      for (let month = 1; month <= 12; month++) {
        const shouldInvest = formData.stopInvestYear === 0 || year <= formData.stopInvestYear;
        const monthlyInvest = shouldInvest ? currentMonthlyAdd : 0;

        currentAmount += monthlyInvest;
        totalInvest += monthlyInvest;

        // 生成随机月收益率 (使用正态分布近似)
        const randomReturn = generateRandomReturn(annualRate / 12, volatility / Math.sqrt(12));
        const monthlyInterest = Math.round(currentAmount * randomReturn);

        currentAmount += monthlyInterest;

        data.push({
          year,
          month,
          period: `${year}年${month}月`,
          totalAmount: Math.round(currentAmount),
          totalInvest: Math.round(totalInvest),
          totalInterest: Math.round(currentAmount - totalInvest)
        });
      }
    }

    simulations.push(data);
  }

  return simulations;
};

// 生成随机收益率 (Box-Muller变换生成正态分布)
const generateRandomReturn = (mean, stdDev) => {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z0 * stdDev;
};

// 计算蒙特卡洛模拟的统计数据
const calculateMonteCarloStats = (simulations) => {
  if (!simulations || simulations.length === 0) return null;

  const finalAmounts = simulations.map(sim => sim[sim.length - 1].totalAmount);
  finalAmounts.sort((a, b) => a - b);

  return {
    min: finalAmounts[0],
    max: finalAmounts[finalAmounts.length - 1],
    median: finalAmounts[Math.floor(finalAmounts.length / 2)],
    p25: finalAmounts[Math.floor(finalAmounts.length * 0.25)],
    p75: finalAmounts[Math.floor(finalAmounts.length * 0.75)],
    mean: finalAmounts.reduce((a, b) => a + b, 0) / finalAmounts.length
  };
};

// 计算年度汇总数据
const calculateYearlyData = (monthlyData) => {
  const yearlyData = [];
  for (let year = 1; year <= formData.years; year++) {
    const lastMonthOfYear = monthlyData.find(d => d.year === year && d.month === 12);
    if (lastMonthOfYear) {
      yearlyData.push({
        period: `第 ${year} 年`,
        totalAmount: lastMonthOfYear.totalAmount,
        totalInvest: lastMonthOfYear.totalInvest,
        totalInterest: lastMonthOfYear.totalInterest
      });
    }
  }
  return yearlyData;
};

// 标普500回测 - 使用真实历史数据或模拟数据
const calculateWithSP500Data = () => {
  let sp500MonthlyReturns;

  // 如果有真实的标普500数据，使用真实数据
  if (sp500Data.value && sp500Data.value.length > 0) {
    const monthlyReturnsData = getMonthlyReturns(sp500Data.value);
    sp500MonthlyReturns = monthlyReturnsData.map(item => item.return);
  } else {
    // 否则使用模拟数据
    sp500MonthlyReturns = generateSP500Returns();
  }

  const data = [];
  let currentAmount = formData.principal;
  let totalInvest = formData.principal;
  let currentMonthlyAdd = formData.monthlyAdd;
  let monthIndex = 0;

  for (let year = 1; year <= formData.years; year++) {
    if (year > 1 && formData.annualGrowthRate > 0) {
      currentMonthlyAdd = currentMonthlyAdd * (1 + formData.annualGrowthRate / 100);
    }

    for (let month = 1; month <= 12; month++) {
      const shouldInvest = formData.stopInvestYear === 0 || year <= formData.stopInvestYear;
      const monthlyInvest = shouldInvest ? currentMonthlyAdd : 0;

      currentAmount += monthlyInvest;
      totalInvest += monthlyInvest;

      // 使用标普500的月度收益率
      const monthlyReturn = sp500MonthlyReturns[monthIndex % sp500MonthlyReturns.length];
      const monthlyInterest = Math.round(currentAmount * monthlyReturn);

      currentAmount += monthlyInterest;
      monthIndex++;

      data.push({
        year,
        month,
        period: `${year}年${month}月`,
        monthlyInvest: Math.round(monthlyInvest),
        monthlyInterest: monthlyInterest,
        totalAmount: Math.round(currentAmount),
        totalInvest: Math.round(totalInvest),
        totalInterest: Math.round(currentAmount - totalInvest)
      });
    }
  }

  // 应用税收
  if (formData.taxRate > 0) {
    const lastItem = data[data.length - 1];
    const profit = lastItem.totalInterest;
    const tax = Math.round(profit * formData.taxRate / 100);
    const afterTaxAmount = lastItem.totalAmount - tax;

    data.forEach(item => {
      item.tax = 0;
    });
    data[data.length - 1].tax = tax;
    data[data.length - 1].afterTaxAmount = afterTaxAmount;
  }

  return data;
};

// 生成模拟的标普500月度收益率
const generateSP500Returns = () => {
  // 基于历史数据的简化模拟
  // 标普500年化收益约10%,年波动率约15%
  const annualReturn = 0.10;
  const annualVolatility = 0.15;
  const monthlyReturn = annualReturn / 12;
  const monthlyVolatility = annualVolatility / Math.sqrt(12);

  const returns = [];
  for (let i = 0; i < 360; i++) { // 30年的月度数据
    returns.push(generateRandomReturn(monthlyReturn, monthlyVolatility));
  }
  return returns;
};

const monthlyData = computed(() => {
  if (formData.useSP500Data) {
    return calculateWithSP500Data();
  }
  return calculateMonthlyData();
});

const yearlyData = computed(() => calculateYearlyData(monthlyData.value));
const displayTableData = computed(() => viewMode.value === 'monthly' ? monthlyData.value : yearlyData.value);

const finalAmount = computed(() => {
  const lastItem = monthlyData.value[monthlyData.value.length - 1];
  return lastItem?.totalAmount || 0;
});

const totalInvested = computed(() => {
  const lastItem = monthlyData.value[monthlyData.value.length - 1];
  return lastItem?.totalInvest || 0;
});

const totalProfit = computed(() => {
  const lastItem = monthlyData.value[monthlyData.value.length - 1];
  return lastItem?.totalInterest || 0;
});

const profitRate = computed(() => {
  if (totalInvested.value === 0) return '0.00';
  return ((totalProfit.value / totalInvested.value) * 100).toFixed(2);
});

const taxAmount = computed(() => {
  if (formData.taxRate === 0) return 0;
  return Math.round(totalProfit.value * formData.taxRate / 100);
});

const afterTaxAmount = computed(() => {
  if (formData.taxRate === 0) return finalAmount.value;
  return finalAmount.value - taxAmount.value;
});

const targetProgress = computed(() => {
  if (!formData.targetAmount || formData.targetAmount === 0) return 0;
  return Math.round((finalAmount.value / formData.targetAmount) * 100);
});

const targetProgressColor = computed(() => {
  const progress = targetProgress.value;
  if (progress >= 100) return '#67c23a';
  if (progress >= 70) return '#409eff';
  if (progress >= 40) return '#e6a23c';
  return '#f56c6c';
});

// 格式化货币
const formatCurrency = (value) => {
  const symbol = currentCurrencySymbol.value;
  // 转换货币
  const convertedValue = convertAmount(value, 'CNY', formData.currency);

  if (convertedValue >= 10000) {
    return `${symbol}${(convertedValue / 10000).toFixed(2)}万`;
  }
  return `${symbol}${convertedValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

// 导出数据功能
const exportData = () => {
  try {
    const csvContent = generateCSV();
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `投资计算明细_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    ElMessage.success('数据导出成功！');
  } catch (error) {
    ElMessage.error('导出失败，请重试');
  }
};

const generateCSV = () => {
  let csv = '月份,月投入,月利息,累计投入,累计利息,月末总资产\n';
  monthlyData.value.forEach(row => {
    csv += `${row.period},${row.monthlyInvest},${row.monthlyInterest},${row.totalInvest},${row.totalInterest},${row.totalAmount}\n`;
  });
  return csv;
};

// 渲染趋势图
const initTrendChart = () => {
  if (!trendChartRef.value) return;
  if (!trendChart) {
    trendChart = echarts.init(trendChartRef.value);
  }

  const chartData = viewMode.value === 'monthly' ? monthlyData.value : yearlyData.value;
  const symbol = currentCurrencySymbol.value;

  // 如果启用蒙特卡洛模拟,显示多条路径
  if (formData.enableMonteCarlo) {
    const simulations = runMonteCarloSimulation(100);
    const stats = calculateMonteCarloStats(simulations);

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        backgroundColor: 'rgba(50, 50, 50, 0.95)',
        borderColor: '#333',
        textStyle: { color: '#fff' },
        position: function (point, params, dom, rect, size) {
          // 智能定位：避免遮挡
          const x = point[0];
          const y = point[1];
          const viewWidth = size.viewSize[0];
          const viewHeight = size.viewSize[1];
          const boxWidth = size.contentSize[0];
          const boxHeight = size.contentSize[1];

          // 如果在右侧，tooltip显示在左边；否则显示在右边
          const posX = x < viewWidth / 2 ? x + 20 : x - boxWidth - 20;
          // tooltip始终显示在鼠标下方，留出更多空间避免遮挡
          const posY = Math.min(y + 30, viewHeight - boxHeight - 10);

          return [posX, posY];
        },
        formatter: function (params) {
          // 只显示主要路径，不显示所有模拟路径
          const mainParams = params.filter(p =>
            p.seriesName === '实际路径' ||
            p.seriesName === '中位数' ||
            p.seriesName === '25%分位' ||
            p.seriesName === '75%分位'
          );

          if (mainParams.length === 0) return '';

          let result = `<div style="font-weight:bold;margin-bottom:8px;">${params[0].name}</div>`;
          mainParams.forEach(param => {
            const value = param.value >= 10000 ? `${symbol}${(param.value / 10000).toFixed(2)}万` : `${symbol}${param.value.toLocaleString()}`;
            result += `<div style="margin:4px 0;">${param.marker} ${param.seriesName}: ${value}</div>`;
          });
          return result;
        }
      },
      legend: {
        data: ['实际路径', '中位数', '25%分位', '75%分位'],
        top: 5,
        textStyle: { fontSize: 12 }
      },
      grid: {
        left: '2%',
        right: '2%',
        bottom: '5%',
        top: '50px',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: chartData.map(d => d.period),
        axisLabel: {
          interval: viewMode.value === 'monthly' ? Math.floor(chartData.length / 12) : 0,
          rotate: viewMode.value === 'monthly' ? 30 : 0,
          fontSize: 11
        },
        axisLine: { lineStyle: { color: '#ddd' } }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: (value) => value >= 10000 ? `${(value / 10000).toFixed(0)}万` : value,
          fontSize: 11
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#f0f0f0' } }
      },
      series: [
        // 显示部分模拟路径(半透明)
        ...simulations.slice(0, 20).map((sim, idx) => ({
          name: `路径${idx}`,
          type: 'line',
          data: sim.map(d => d.totalAmount),
          lineStyle: { width: 1, opacity: 0.1, color: '#999' },
          symbol: 'none',
          silent: true,
          animation: false
        })),
        // 实际计算路径
        {
          name: '实际路径',
          type: 'line',
          data: chartData.map(d => d.totalAmount),
          color: '#fac858',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3 },
          z: 10
        },
        // 中位数
        {
          name: '中位数',
          type: 'line',
          data: simulations[Math.floor(simulations.length / 2)].map(d => d.totalAmount),
          color: '#5470c6',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2, type: 'dashed' },
          z: 9
        }
      ],
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    };

    trendChart.setOption(option, true);
    return;
  }

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      backgroundColor: 'rgba(50, 50, 50, 0.95)',
      borderColor: '#333',
      textStyle: { color: '#fff' },
      formatter: function (params) {
        let result = `<div style="font-weight:bold;margin-bottom:8px;">${params[0].name}</div>`;
        params.forEach(param => {
          const value = param.value >= 10000 ? `${symbol}${(param.value / 10000).toFixed(2)}万` : `${symbol}${param.value.toLocaleString()}`;
          result += `<div style="margin:4px 0;">${param.marker} ${param.seriesName}: ${value}</div>`;
        });
        return result;
      }
    },
    legend: {
      data: ['累计本金', '累计利息', '总资产'],
      top: 5,
      textStyle: { fontSize: 12 }
    },
    grid: {
      left: '2%',
      right: '2%',
      bottom: '5%',
      top: '50px',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: chartData.map(d => d.period),
      axisLabel: {
        interval: viewMode.value === 'monthly' ? Math.floor(chartData.length / 12) : 0,
        rotate: viewMode.value === 'monthly' ? 30 : 0,
        fontSize: 11
      },
      axisLine: { lineStyle: { color: '#ddd' } }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value) => value >= 10000 ? `${(value / 10000).toFixed(0)}万` : value,
        fontSize: 11
      },
      splitLine: { lineStyle: { type: 'dashed', color: '#f0f0f0' } }
    },
    series: [
      {
        name: '累计本金',
        type: 'line',
        stack: 'total',
        areaStyle: { opacity: 0.6 },
        emphasis: { focus: 'series' },
        data: chartData.map(d => d.totalInvest),
        color: '#5470c6',
        smooth: true,
        symbol: 'none'
      },
      {
        name: '累计利息',
        type: 'line',
        stack: 'total',
        areaStyle: { opacity: 0.6 },
        emphasis: { focus: 'series' },
        data: chartData.map(d => d.totalInterest),
        color: '#91cc75',
        smooth: true,
        symbol: 'none'
      },
      {
        name: '总资产',
        type: 'line',
        data: chartData.map(d => d.totalAmount),
        color: '#fac858',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3 }
      }
    ],
    animationDuration: 1000,
    animationEasing: 'cubicOut'
  };
  trendChart.setOption(option);
};

// 渲染饼图
const initPieChart = () => {
  if (!pieChartRef.value) return;
  if (!pieChart) {
    pieChart = echarts.init(pieChartRef.value);
  }

  const option = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(50, 50, 50, 0.95)',
      borderColor: '#333',
      textStyle: { color: '#fff' },
      formatter: (params) => {
        const value = params.value >= 10000 ? `¥${(params.value / 10000).toFixed(2)}万` : `¥${params.value.toLocaleString()}`;
        return `<div style="font-weight:bold;margin-bottom:4px;">${params.name}</div><div>${value} (${params.percent}%)</div>`;
      }
    },
    legend: {
      orient: 'horizontal',
      left: 'center',
      top: 5,
      textStyle: { fontSize: 12 }
    },
    series: [
      {
        name: '资产构成',
        type: 'pie',
        radius: ['45%', '75%'],
        center: ['50%', '55%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          fontSize: 13,
          fontWeight: 'bold'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          },
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        },
        data: [
          { value: totalInvested.value, name: '累计投入', itemStyle: { color: '#5470c6' } },
          { value: totalProfit.value, name: '累计收益', itemStyle: { color: '#91cc75' } }
        ]
      }
    ],
    animationDuration: 1000,
    animationEasing: 'cubicOut'
  };
  pieChart.setOption(option);
};

// 渲染柱状图
const initBarChart = () => {
  if (!barChartRef.value) return;
  if (!barChart) {
    barChart = echarts.init(barChartRef.value);
  }

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(50, 50, 50, 0.95)',
      borderColor: '#333',
      textStyle: { color: '#fff' },
      formatter: function (params) {
        let result = `<div style="font-weight:bold;margin-bottom:8px;">${params[0].name}</div>`;
        params.forEach(param => {
          const value = param.value >= 10000 ? `¥${(param.value / 10000).toFixed(2)}万` : `¥${param.value.toLocaleString()}`;
          result += `<div style="margin:4px 0;">${param.marker} ${param.seriesName}: ${value}</div>`;
        });
        return result;
      }
    },
    legend: {
      data: ['投入本金', '利息收益'],
      top: 5,
      textStyle: { fontSize: 12 }
    },
    grid: {
      left: '2%',
      right: '2%',
      bottom: '5%',
      top: '50px',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: yearlyData.value.map(d => d.period),
      axisLine: { lineStyle: { color: '#ddd' } }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value) => value >= 10000 ? `${(value / 10000).toFixed(0)}万` : value,
        fontSize: 11
      },
      splitLine: { lineStyle: { type: 'dashed', color: '#f0f0f0' } }
    },
    series: [
      {
        name: '投入本金',
        type: 'bar',
        stack: 'total',
        data: yearlyData.value.map(d => d.totalInvest),
        itemStyle: { color: '#5470c6', borderRadius: [0, 0, 4, 4] },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } }
      },
      {
        name: '利息收益',
        type: 'bar',
        stack: 'total',
        data: yearlyData.value.map(d => d.totalInterest),
        itemStyle: { color: '#91cc75', borderRadius: [4, 4, 0, 0] },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } }
      }
    ],
    animationDuration: 1000,
    animationEasing: 'cubicOut'
  };
  barChart.setOption(option);
};

// 渲染仪表盘
const initGaugeChart = () => {
  if (!gaugeChartRef.value) return;
  if (!gaugeChart) {
    gaugeChart = echarts.init(gaugeChartRef.value);
  }

  const progress = formData.targetAmount > 0 ? Math.min((finalAmount.value / formData.targetAmount) * 100, 100) : 0;

  const option = {
    series: [
      {
        type: 'gauge',
        center: ['50%', '50%'],
        radius: '85%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        splitNumber: 10,
        itemStyle: {
          color: progress >= 100 ? '#67c23a' : progress >= 70 ? '#409eff' : progress >= 40 ? '#e6a23c' : '#f56c6c'
        },
        progress: {
          show: true,
          width: 35
        },
        pointer: {
          show: false
        },
        axisLine: {
          lineStyle: {
            width: 35,
            color: [[1, '#e0e0e0']]
          }
        },
        axisTick: {
          distance: -40,
          splitNumber: 5,
          lineStyle: {
            width: 2,
            color: '#999'
          }
        },
        splitLine: {
          distance: -46,
          length: 16,
          lineStyle: {
            width: 3,
            color: '#999'
          }
        },
        axisLabel: {
          distance: -25,
          color: '#999',
          fontSize: 15,
          formatter: (value) => value + '%'
        },
        anchor: {
          show: false
        },
        title: {
          show: false
        },
        detail: {
          valueAnimation: true,
          width: '60%',
          lineHeight: 50,
          borderRadius: 8,
          offsetCenter: [0, '0%'],
          fontSize: 48,
          fontWeight: 'bolder',
          formatter: '{value}%',
          color: 'inherit'
        },
        data: [
          {
            value: progress.toFixed(1),
            name: ''
          }
        ]
      },
      {
        type: 'gauge',
        center: ['50%', '50%'],
        radius: '85%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        itemStyle: {
          color: '#67c23a'
        },
        progress: {
          show: true,
          width: 10
        },
        pointer: {
          show: false
        },
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        splitLine: {
          show: false
        },
        axisLabel: {
          show: false
        },
        detail: {
          show: false
        },
        data: [
          {
            value: progress
          }
        ]
      }
    ]
  };

  if (formData.targetAmount > 0) {
    option.title = {
      text: `目标: ${formatCurrency(formData.targetAmount)}\n当前: ${formatCurrency(finalAmount.value)}`,
      left: 'center',
      bottom: '5%',
      textStyle: {
        fontSize: 15,
        color: '#666',
        lineHeight: 24
      }
    };
  } else {
    option.title = {
      text: '请设置目标金额',
      left: 'center',
      bottom: '5%',
      textStyle: {
        fontSize: 16,
        color: '#999'
      }
    };
  }

  gaugeChart.setOption(option);
};

// 初始化所有图表
const initAllCharts = () => {
  initTrendChart();
  initPieChart();
  initBarChart();
  initGaugeChart();
};

// 窗口大小改变时调整图表
const handleResize = () => {
  trendChart?.resize();
  pieChart?.resize();
  barChart?.resize();
  gaugeChart?.resize();
};

watch([() => formData, viewMode], () => {
  initAllCharts();
}, { deep: true });

// 监听货币变化
watch(() => formData.currency, () => {
  initAllCharts(); // 重新渲染图表以显示转换后的货币
});

// 监听标普500数据开关
watch(() => formData.useSP500Data, (newValue) => {
  if (newValue && !sp500Data.value) {
    fetchSP500Data();
  }
});

watch(activeChart, () => {
  setTimeout(() => handleResize(), 300);
});

onMounted(() => {
  initAllCharts();
  window.addEventListener('resize', handleResize);
  fetchExchangeRates(); // 获取实时汇率
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  trendChart?.dispose();
  pieChart?.dispose();
  barChart?.dispose();
  gaugeChart?.dispose();
});
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.calculator-container {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 0;
}

/* 顶部标题 */
.header-section {
  text-align: center;
  padding: 40px 20px 30px;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.main-title {
  font-size: 28px;
  font-weight: 600;
  margin: 0;
  color: #303133;
}

/* 主内容区 */
.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 20px 40px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 输入卡片 */
.input-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  border: none;
}

.calculator-form {
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.advanced-grid {
  margin-top: 16px;
}

.calculator-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.calculator-form :deep(.el-form-item__label) {
  font-size: 13px;
  font-weight: 500;
  color: #606266;
  padding-bottom: 6px;
}

.calculator-form :deep(.el-input-number) {
  width: 100%;
}

.calculator-form :deep(.el-input-number .el-input__wrapper) {
  padding: 6px 12px;
  border-radius: 6px;
}

.full-width {
  width: 100%;
}

/* 高级选项切换 */
.advanced-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  cursor: pointer;
  color: #409eff;
  font-size: 14px;
  font-weight: 500;
  border-top: 1px solid #ebeef5;
  margin-top: 8px;
  user-select: none;
}

.advanced-toggle:hover {
  color: #66b1ff;
}

.toggle-arrow {
  font-size: 12px;
  transition: transform 0.3s;
}

/* 统计卡片区域 */
.stats-section {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  border-color: #409eff;
}

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
  font-weight: 500;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
  word-break: break-all;
}

.stat-value.primary {
  color: #409eff;
  font-size: 28px;
}

.stat-value.success {
  color: #67c23a;
}

.stat-value.warning {
  color: #e6a23c;
}

.stat-value.info {
  color: #409eff;
}

/* 图表卡片 */
.chart-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  border: none;
}

.chart-header {
  margin-bottom: 16px;
}

.chart-tabs {
  display: flex;
  gap: 8px;
  border-bottom: 2px solid #ebeef5;
  padding-bottom: 8px;
}

.chart-tab {
  padding: 8px 20px;
  border-radius: 6px 6px 0 0;
  cursor: pointer;
  transition: all 0.3s ease;
  background: transparent;
  color: #606266;
  font-size: 14px;
  font-weight: 500;
  border: none;
}

.chart-tab:hover {
  background: #f5f7fa;
  color: #409eff;
}

.chart-tab.active {
  background: #409eff;
  color: white;
}

.chart-content {
  position: relative;
  min-height: 400px;
}

.chart-canvas {
  width: 100%;
  height: 400px;
}

/* 表格卡片 */
.table-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  border: none;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.table-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.data-table {
  font-size: 13px;
}

.data-table :deep(.el-table__header th) {
  background: #f5f7fa;
  color: #606266;
  font-weight: 600;
}

.profit-text {
  color: #67c23a;
  font-weight: 600;
}

.total-text {
  color: #409eff;
  font-weight: 700;
}


/* 响应式设计 */
@media screen and (max-width: 1200px) {
  .form-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .stats-section {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media screen and (max-width: 768px) {
  .header-section {
    padding: 30px 16px 24px;
  }

  .main-title {
    font-size: 24px;
  }

  .content-wrapper {
    padding: 16px 16px 32px;
    gap: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .stats-section {
    grid-template-columns: 1fr;
  }

  .stat-value {
    font-size: 20px;
  }

  .stat-value.primary {
    font-size: 24px;
  }

  .chart-tabs {
    flex-wrap: wrap;
  }

  .chart-tab {
    flex: 1;
    min-width: calc(33.33% - 6px);
    text-align: center;
    padding: 8px 12px;
  }

  .chart-canvas {
    height: 300px;
  }

  .table-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .table-actions {
    width: 100%;
    flex-direction: column;
  }

  .table-actions .el-radio-group,
  .table-actions .el-button {
    width: 100%;
  }
}

@media screen and (max-width: 480px) {
  .main-title {
    font-size: 20px;
  }

  .stat-value {
    font-size: 18px;
  }

  .stat-value.primary {
    font-size: 22px;
  }

  .chart-tab {
    min-width: 100%;
    padding: 10px;
  }

  .data-table {
    font-size: 12px;
  }
}
</style>