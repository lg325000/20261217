import { createWorkBuddyCloud } from '@tencent-ai/workbuddy-cloud-sdk'

// publicConfig 来自 workbuddy_cloud_service 激活云服务时的返回值。
// 这里是唯一的配置来源：页面、数据库、登录、存储都复用同一个 client。
export const publicConfig = {
  endpoint: 'https://shanye-outdoor-11092.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_ecTWhufNmM4To3ubTObgMO_6vgPDT0RqxY6bfBq30cc0kMgXgHFjwLI',
}

export const cloud = createWorkBuddyCloud({
  endpoint: publicConfig.endpoint,
  oauthRelayBaseUrl: publicConfig.oauthRelayBaseUrl,
  publishableKey: publicConfig.publishableKey,
})
