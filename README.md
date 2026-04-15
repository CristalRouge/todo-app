# Todo App

一个功能完善的待办事项管理应用，支持 Web 和 Android 平台。

## 项目结构

```
todo-app-monorepo/
├── web/          # Web 版本 (React + TypeScript)
└── android/      # Android 版本 (Kotlin + Jetpack Compose)
```

## 功能特性

- ✅ 添加/删除/完成待办事项
- ✅ 计划完成时间（可选）
- ✅ 长期任务（无截止日期）
- ✅ 过期任务自动标记
- ✅ 筛选视图（全部/待完成/已完成）
- ✅ 清除已完成任务
- ✅ 深色模式
- ✅ 数据本地持久化存储

## 技术栈

### Web 版本
- React 18 + TypeScript
- Vite 构建工具
- Tailwind CSS
- IndexedDB (SQLite 风格存储)

### Android 版本
- Kotlin
- Jetpack Compose
- Room 数据库
- Material Design 3

## 在线预览

**Web 版本：** https://husfn1tsqvpd.space.minimaxi.com

## 在 Android Studio 中编译 Android 版本

```bash
cd android
./gradlew assembleDebug
```

APK 输出位置: `app/build/outputs/apk/debug/app-debug.apk`

## 许可证

MIT License
