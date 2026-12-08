# 动态照片导出说明

动态导出采用逐帧固定时间步长：3 秒、30 fps、90 帧，优先走 Mediabunny/WebCodecs；浏览器不支持编码时应降级为 720p、WebM 或 PNG，并明确显示降级状态。编码器队列逐帧回压，不把 90 张原始帧全部留在内存。

Android Motion Photo 需要 JPEG 主图、追加 MP4 以及 XMP `Camera:MotionPhoto` / `Container:Directory` 元数据；桌面浏览器无法代表真实图库导入，故实验版必须显式标注未真机验证。

Apple Live Photo 需要配对静态图和 MOV、相同 `assetIdentifier`、QuickTime still-image-time 元数据，并通过原生 Photos API 写入。普通 MP4 下载不标注为 Live Photo；当前 Windows 开发环境未完成真实 iPhone 验证。
