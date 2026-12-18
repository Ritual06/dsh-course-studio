// 兼容入口：运行时使用 tutor-runtime.js，以独立模块 URL 热加载最新实现。
// 既有测试和外部引用继续可从 lib/tutor.js 导入同一份实现。
export * from './tutor-runtime.js';
