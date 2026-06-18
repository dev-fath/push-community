import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../features/auth/auth_repository.dart';
import '../repositories/user_api_repository.dart';
import '../services/analytics_service.dart';
import '../services/foreground_push_banner.dart';

// Design Ref: §2.5.2 — FCM payload + consent sync
class FcmService {
  FcmService({
    required FirebaseMessaging messaging,
    required FcmTokenRepository tokenRepository,
    required AnalyticsService analytics,
  })  : _messaging = messaging,
        _tokenRepository = tokenRepository,
        _analytics = analytics;

  final FirebaseMessaging _messaging;
  final FcmTokenRepository _tokenRepository;
  final AnalyticsService _analytics;

  StreamSubscription<String>? _tokenRefreshSub;
  StreamSubscription<RemoteMessage>? _foregroundSub;
  StreamSubscription<RemoteMessage>? _openedSub;

  Future<void> initialize(WidgetRef ref) async {
    await _messaging.setForegroundNotificationPresentationOptions(
      alert: false,
      badge: false,
      sound: false,
    );

    _foregroundSub = FirebaseMessaging.onMessage.listen((message) {
      final notification = message.notification;
      final postId = message.data['postId'];
      if (notification != null && postId != null) {
        foregroundPushBannerKey.currentState?.showBanner(
          title: notification.title ?? '새 공지',
          body: notification.body ?? '',
          postId: postId,
        );
      }
    });

    _openedSub = FirebaseMessaging.onMessageOpenedApp.listen((message) {
      _handleOpen(message, ref);
    });

    _tokenRefreshSub = _messaging.onTokenRefresh.listen((token) async {
      await registerToken(token: token, pushConsent: null);
    });

    final initial = await _messaging.getInitialMessage();
    if (initial != null) {
      _handleOpen(initial, ref);
    }
  }

  void _handleOpen(RemoteMessage message, WidgetRef ref) {
    final postId = message.data['postId'];
    if (postId != null) {
      ref.read(pendingDeeplinkProvider.notifier).state = postId;
      unawaited(_analytics.logPushOpen(postId));
    }
  }

  Future<bool> requestPermission() async {
    final settings = await _messaging.requestPermission();
    return settings.authorizationStatus == AuthorizationStatus.authorized ||
        settings.authorizationStatus == AuthorizationStatus.provisional;
  }

  Future<void> registerToken({
    required String token,
    bool? pushConsent,
  }) async {
    await _tokenRepository.upsertToken(
      token: token,
      platform: currentPlatformName(),
      pushConsent: pushConsent,
    );
  }

  Future<String?> getToken() => _messaging.getToken();

  Future<void> syncConsent({
    required bool pushConsent,
    required String version,
  }) async {
    await _tokenRepository.updateConsent(
      pushConsent: pushConsent,
      version: version,
    );
    await _analytics.logPushConsentChanged(pushConsent);
  }

  Future<void> dispose() async {
    await _tokenRefreshSub?.cancel();
    await _foregroundSub?.cancel();
    await _openedSub?.cancel();
  }
}

final fcmServiceProvider = Provider<FcmService>((ref) {
  return FcmService(
    messaging: FirebaseMessaging.instance,
    tokenRepository: ref.watch(fcmTokenRepositoryProvider),
    analytics: ref.watch(analyticsServiceProvider),
  );
});
