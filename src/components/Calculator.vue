<template>
  <div class="calculator-container">
    <!-- 顶部标题栏 -->
    <div class="header-section">
      <h1 class="main-title">投资复利计算器</h1>
      <p class="subtitle">让时间成为财富的朋友</p>
    </div>

    <!-- 主内容区 -->
    <div class="content-wrapper">
      <!-- 左侧输入区域 -->
      <div class="input-section">
        <el-card class="input-card" :body-style="{ padding: '24px' }">
          <el-form label-position="top" class="calculator-form">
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
              <el-slider
                v-model="formData.years"
                :min="1"
                :max="30"
                show-input
                :show-input-controls="false"
              />
            </el-form-item>
            <el-form-item label="目标金额（可选）">
              <el-input-number
                v-model="formData.targetAmount"
                :min="0"
                :step="100000"
                :controls="false"
                class="full-width"
                placeholder="设置目标"
              >
                <template #suffix>元</template>
              </el-input-number>
            </el-form-item>
          </el-form>

          <el-button type="primary" @click="exportData" class="export-btn" style="width: 100%;">
            导出数据
          </el-button>
        </el-card>

        <!-- 核心数据卡片 -->
        <div class="stats-grid">
          <div class="stat-card primary-card">
            <div class="stat-icon">💰</div>
            <div class="stat-content">
              <div class="stat-label">最终资产</div>
              <div class="stat-value">{{ formatCurrency(finalAmount) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-content">
              <div class="stat-label">累计投入</div>
              <div class="stat-value">{{ formatCurrency(totalInvested) }}</div>
            </div>
          </div>
          <div class="stat-card success-card">
            <div class="stat-icon">📈</div>
            <div class="stat-content">
              <div class="stat-label">收益金额</div>
              <div class="stat-value">{{ formatCurrency(totalProfit) }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🎯</div>
            <div class="stat-content">
              <div class="stat-label">收益率</div>
              <div class="stat-value">{{ profitRate }}%</div>
            </div>
          </div>
        </div>

        <!-- 目标进度 -->
        <el-card v-if="formData.targetAmount && formData.targetAmount > 0" class="target-card" :body-style="{ padding: '20px' }">
          <div class="target-header">
            <span class="target-label">目标进度</span>
            <span class="target-percent">{{ targetProgress }}%</span>
          </div>
          <el-progress
            :percentage="Math.min(targetProgress, 100)"
            :color="targetProgressColor"
            :stroke-width="12"
            style="margin: 12px 0;"
          />
          <div class="target-status" :style="{ color: finalAmount >= formData.targetAmount ? '#67c23a' : '#e6a23c' }">
            {{ finalAmount >= formData.targetAmount ? '目标已达成' : `还差 ${formatCurrency(formData.targetAmount - finalAmount)}` }}
          </div>
        </el-card>
      </div>

      <!-- 右侧图表区域 -->
      <div class="chart-section">
        <!-- 图表切换 -->
        <el-card class="chart-card" :body-style="{ padding: '24px', height: '100%' }">
          <div class="chart-tabs">
            <div
              v-for="tab in chartTabs"
              :key="tab.key"
              :class="['chart-tab', { active: activeChart === tab.key }]"
              @click="activeChart = tab.key"
            >
              <span class="tab-icon">{{ tab.icon }}</span>
              <span class="tab-label">{{ tab.label }}</span>
            </div>
          </div>

          <div class="chart-content">
            <div v-show="activeChart === 'trend'" ref="trendChartRef" class="chart-container"></div>
            <div v-show="activeChart === 'pie'" ref="pieChartRef" class="chart-container"></div>
            <div v-show="activeChart === 'bar'" ref="barChartRef" class="chart-container"></div>
            <div v-show="activeChart === 'gauge'" ref="gaugeChartRef" class="chart-container"></div>
          </div>
        </el-card>

        <!-- 数据明细 -->
        <el-card class="detail-card" :body-style="{ padding: '24px' }">
          <div class="detail-header">
            <h3 class="detail-title">收益明细</h3>
            <el-radio-group v-model="viewMode" size="small">
              <el-radio-button label="monthly">按月</el-radio-button>
              <el-radio-button label="yearly">按年</el-radio-button>
            </el-radio-group>
          </div>

          <el-table
            :data="displayTableData"
            stripe
            style="width: 100%"
            max-height="350"
            class="detail-table"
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
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import { ElMessage } from 'element-plus';

const formData = reactive({
  principal: 100000,
  monthlyAdd: 5000,
  annualRate: 10,
  years: 5,
  targetAmount: 0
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
  { key: 'trend', label: '趋势分析', icon: '📈' },
  { key: 'pie', label: '构成占比', icon: '🥧' },
  { key: 'bar', label: '年度对比', icon: '📊' },
  { key: 'gauge', label: '目标进度', icon: '🎯' }
];

// 计算每月明细数据
const calculateMonthlyData = () => {
  const data = [];
  let currentAmount = formData.principal;
  let totalInvest = formData.principal;
  const monthlyRate = formData.annualRate / 100 / 12;
  let previousAmount = formData.principal;

  for (let year = 1; year <= formData.years; year++) {
    for (let month = 1; month <= 12; month++) {
      // 先加入每月投资
      currentAmount += formData.monthlyAdd;
      totalInvest += formData.monthlyAdd;

      // 计算本月利息
      const monthlyInterest = Math.round(currentAmount * monthlyRate);

      // 加上利息
      currentAmount += monthlyInterest;

      data.push({
        year,
        month,
        period: `${year}年${month}月`,
        monthlyInvest: formData.monthlyAdd,
        monthlyInterest: monthlyInterest,
        totalAmount: Math.round(currentAmount),
        totalInvest: Math.round(totalInvest),
        totalInterest: Math.round(currentAmount - totalInvest)
      });

      previousAmount = currentAmount;
    }
  }
  return data;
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

const monthlyData = computed(() => calculateMonthlyData());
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
  if (value >= 10000) {
    return `¥${(value / 10000).toFixed(2)}万`;
  }
  return `¥${value.toLocaleString()}`;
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
          const value = param.value >= 10000 ? `¥${(param.value / 10000).toFixed(2)}万` : `¥${param.value.toLocaleString()}`;
          result += `<div style="margin:4px 0;">${param.marker} ${param.seriesName}: ${value}</div>`;
        });
        return result;
      }
    },
    legend: {
      data: ['累计本金', '累计利息', '总资产'],
      top: 20,
      textStyle: { fontSize: 13 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '70px',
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
      orient: 'vertical',
      left: 'left',
      top: 'center',
      textStyle: { fontSize: 13 }
    },
    series: [
      {
        name: '资产构成',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['60%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          fontSize: 12
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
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
      top: 20,
      textStyle: { fontSize: 13 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '70px',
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
        center: ['50%', '60%'],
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
          width: 30
        },
        pointer: {
          show: false
        },
        axisLine: {
          lineStyle: {
            width: 30,
            color: [[1, '#e0e0e0']]
          }
        },
        axisTick: {
          distance: -35,
          splitNumber: 5,
          lineStyle: {
            width: 2,
            color: '#999'
          }
        },
        splitLine: {
          distance: -40,
          length: 14,
          lineStyle: {
            width: 3,
            color: '#999'
          }
        },
        axisLabel: {
          distance: -20,
          color: '#999',
          fontSize: 14,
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
          lineHeight: 40,
          borderRadius: 8,
          offsetCenter: [0, '-15%'],
          fontSize: 40,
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
        center: ['50%', '60%'],
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        itemStyle: {
          color: '#67c23a'
        },
        progress: {
          show: true,
          width: 8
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
      top: '75%',
      textStyle: {
        fontSize: 14,
        color: '#666',
        lineHeight: 22
      }
    };
  } else {
    option.title = {
      text: '请设置目标金额',
      left: 'center',
      top: '75%',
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

watch(activeChart, () => {
  setTimeout(() => handleResize(), 300);
});

onMounted(() => {
  initAllCharts();
  window.addEventListener('resize', handleResize);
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 0;
}

/* 顶部标题 */
.header-section {
  text-align: center;
  padding: 48px 20px 32px;
  color: white;
}

.main-title {
  font-size: 36px;
  font-weight: 700;
  margin: 0 0 12px 0;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 16px;
  opacity: 0.9;
  margin: 0;
  font-weight: 300;
}

/* 主内容区 */
.content-wrapper {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px 40px;
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 24px;
}

/* 左侧输入区 */
.input-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input-card {
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  border: none;
}

.calculator-form {
  margin: 0;
}

.calculator-form :deep(.el-form-item) {
  margin-bottom: 24px;
}

.calculator-form :deep(.el-form-item__label) {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  padding-bottom: 8px;
}

.calculator-form :deep(.el-input-number) {
  width: 100%;
}

.calculator-form :deep(.el-input-number .el-input__wrapper) {
  padding: 8px 12px;
  border-radius: 8px;
}

.calculator-form :deep(.el-slider__runway) {
  margin: 16px 0;
}

.full-width {
  width: 100%;
}

.export-btn {
  border-radius: 8px;
  height: 44px;
  font-size: 15px;
  font-weight: 500;
}

/* 统计卡片网格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.stat-card.primary-card {
  grid-column: 1 / -1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.stat-card.success-card {
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
}

.stat-icon {
  font-size: 32px;
  line-height: 1;
}

.stat-content {
  flex: 1;
  min-width: 0;
}

.stat-label {
  display: block;
  font-size: 13px;
  opacity: 0.85;
  margin-bottom: 4px;
  font-weight: 400;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  word-break: break-all;
}

.primary-card .stat-value {
  font-size: 28px;
}

/* 目标卡片 */
.target-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  border: none;
}

.target-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.target-label {
  font-size: 14px;
  font-weight: 500;
  color: #666;
}

.target-percent {
  font-size: 18px;
  font-weight: 700;
  color: #409eff;
}

.target-status {
  text-align: center;
  font-size: 14px;
  font-weight: 500;
  margin-top: 8px;
}

/* 右侧图表区 */
.chart-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chart-card,
.detail-card {
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  border: none;
}

.chart-card {
  flex: 1;
  min-height: 500px;
}

/* 图表切换标签 */
.chart-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  border-bottom: 2px solid #f0f0f0;
  padding-bottom: 12px;
}

.chart-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: #f8f9fa;
  border: 1px solid transparent;
}

.chart-tab:hover {
  background: #e9ecef;
}

.chart-tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.tab-icon {
  font-size: 18px;
  line-height: 1;
}

.tab-label {
  font-size: 14px;
  font-weight: 500;
}

.chart-content {
  position: relative;
  flex: 1;
  min-height: 380px;
}

.chart-container {
  width: 100%;
  height: 100%;
  min-height: 380px;
}

/* 明细区域 */
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.detail-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.detail-table {
  font-size: 14px;
}

.detail-table :deep(.el-table__header th) {
  background: #f8f9fa;
  color: #666;
  font-weight: 600;
}

.profit-text {
  color: #67c23a;
  font-weight: 600;
}

.total-text {
  color: #409eff;
  font-weight: 700;
  font-size: 15px;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
  .content-wrapper {
    grid-template-columns: 1fr;
  }

  .chart-card {
    min-height: 450px;
  }
}

@media screen and (max-width: 768px) {
  .header-section {
    padding: 32px 16px 24px;
  }

  .main-title {
    font-size: 28px;
  }

  .subtitle {
    font-size: 14px;
  }

  .content-wrapper {
    padding: 0 16px 32px;
    gap: 16px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .stat-card.primary-card {
    grid-column: 1;
  }

  .chart-tabs {
    flex-wrap: wrap;
    gap: 6px;
  }

  .chart-tab {
    flex: 1;
    min-width: calc(50% - 3px);
    padding: 8px 12px;
    justify-content: center;
  }

  .tab-label {
    font-size: 13px;
  }

  .chart-container {
    min-height: 320px;
  }

  .detail-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
}

@media screen and (max-width: 480px) {
  .main-title {
    font-size: 24px;
  }

  .stat-icon {
    font-size: 28px;
  }

  .stat-value {
    font-size: 18px;
  }

  .primary-card .stat-value {
    font-size: 24px;
  }

  .chart-tab {
    min-width: 100%;
    padding: 10px;
  }

  .detail-table {
    font-size: 12px;
  }
}
</style>