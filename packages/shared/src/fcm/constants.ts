// Design Ref: §2.5 — FCM multicast
export const FCM_ANDROID_CHANNEL_ID = 'push_community_alerts';

export const FCM_BATCH_SIZE = 500;

export interface FcmMessagePayload {
  title: string;
  body: string;
  postId: string;
}

export function buildFcmMulticastMessage(
  tokens: string[],
  payload: FcmMessagePayload,
) {
  const deeplink = `pushcommunity://posts/${payload.postId}`;
  return {
    tokens,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: {
      postId: payload.postId,
      deeplink,
    },
    android: {
      notification: {
        channelId: FCM_ANDROID_CHANNEL_ID,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: 'default',
        },
      },
    },
  };
}

export function chunkTokens(tokens: string[], size = FCM_BATCH_SIZE): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < tokens.length; i += size) {
    chunks.push(tokens.slice(i, i + size));
  }
  return chunks;
}
