# 投资复利动态计算器

一个基于 Vue 3 的投资复利计算器，帮助用户直观地了解长期投资的复利效应，支持实时动态计算和可视化展示。

## 在线访问

🌐 **网站地址**: https://money.131133.xyz

## 功能特性

- 💰 **灵活配置**: 支持设置初始本金、每月定投金额、年化收益率和投资年限
- 📊 **可视化图表**: 使用 ECharts 展示累计本金和利息增长的堆叠面积图
- 📋 **详细明细**: 按年度展示累计投入本金、累计利息和总资产
- ⚡ **实时计算**: 参数调整时实时更新计算结果和图表
- 📱 **响应式设计**: 支持桌面端和移动端访问

## 技术栈

- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **UI 组件库**: Element Plus
- **图表库**: ECharts
- **样式**: Scoped CSS

## 项目结构

```
MakeMoney/
├── src/
│   ├── components/
│   │   └── Calculator.vue      # 计算器核心组件
│   ├── App.vue                 # 根组件
│   └── main.js                 # 应用入口
├── dist/                       # 构建输出目录
├── index.html                  # HTML 模板
├── package.json                # 项目配置
└── vite.config.js             # Vite 配置
```

## 本地开发

### 环境要求

- Node.js >= 16
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:5173` 查看应用。

### 构建生产版本

```bash
npm run build
```

构建产物将输出到 `dist` 目录。

### 预览生产构建

```bash
npm run preview
```

## 使用说明

1. **初始本金**: 输入你的初始投资金额（单位：元）
2. **每月固定投资**: 设置每月定投金额（单位：元）
3. **预期年化收益率**: 填写预期的年化投资回报率（单位：%）
4. **投资时长**: 通过滑块选择投资年限（1-30 年）

调整参数后，系统会自动计算并更新：
- 最终总资产预估
- 资产增长趋势图
- 年度收益明细表

## 计算公式

本计算器采用复利计算公式，每月计息：

```
月利率 = 年化收益率 / 12
每月资产 = (上月资产 + 当月定投) × (1 + 月利率)
```

## 部署

项目已部署至：

- **域名**: https://money.131133.xyz
- **部署路径**: `/var/www/investment-calculator`
- **Web 服务器**: Nginx
- **SSL 证书**: Let's Encrypt (自动续期)

### 部署配置

nginx 配置包含以下特性：
- HTTP 自动重定向到 HTTPS
- Gzip 压缩
- 静态资源缓存（1年）
- 安全头配置（HSTS、X-Frame-Options 等）
- SPA 路由支持

## 许可证

MIT License

## 作者

本项目由 Claude Code 协助开发和部署。
