# Doro Chat

一个带有 Live2D 角色的互动 AI 聊天助手。

## 功能特性

- **AI 对话** - 支持 DeepSeek-V3、Qwen 等大模型
- **天气查询** - 实时天气信息
- **每日占卜** - 塔罗牌运势
- **番茄钟** - 专注计时器
- **猜拳游戏** - 石头剪刀布
- **随机事件** - 惊喜互动
- **风格切换** - 腹黑风 / 可爱风 / 吐槽风

## 运行

```bash
npm install
npm run dev
```

## 配置

在 `.env.local` 中配置环境变量：

```env
# SiliconFlow API (AI 对话)
VITE_SILICONFLOW_API_KEY="your-api-key"
VITE_SILICONFLOW_API_BASE="https://api.siliconflow.cn/v1"
VITE_AI_MODEL="deepseek-ai/DeepSeek-V3"

# 天气 API
VITE_WEATHER_API_KEY="your-weather-api-key"
```

### 可用 AI 模型

- `deepseek-ai/DeepSeek-V3` (默认)
- `Qwen/Qwen2.5-72B-Instruct`
- `THUDM/glm-4-9b-chat`

## 技术栈

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Motion (Framer Motion)
- Live2D (pixi-live2d-display)
- SiliconFlow API

## 项目结构

```
src/
├── components/      # UI 组件
├── constants/       # 常量配置
├── hooks/           # 自定义 hooks
├── services/        # API 服务
├── App.tsx          # 主组件
└── main.tsx         # 入口文件
```
