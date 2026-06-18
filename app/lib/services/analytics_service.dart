import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Design Ref: §5.4 — P0 Analytics events
class AnalyticsService {
  AnalyticsService(this._analytics);

  final FirebaseAnalytics _analytics;

  Future<void> logPushOpen(String postId) => _analytics.logEvent(
        name: 'push_open',
        parameters: {'postId': postId},
      );

  Future<void> logPostView(String postId, String status) => _analytics.logEvent(
        name: 'post_view',
        parameters: {'postId': postId, 'status': status},
      );

  Future<void> logCommentCreate(String postId, String commentId) =>
      _analytics.logEvent(
        name: 'comment_create',
        parameters: {'postId': postId, 'commentId': commentId},
      );

  Future<void> logPushConsentChanged(bool granted) => _analytics.logEvent(
        name: 'push_consent_changed',
        parameters: {'granted': granted},
      );

  Future<void> logCommentReport(String commentId) => _analytics.logEvent(
        name: 'comment_report',
        parameters: {'commentId': commentId},
      );
}

final analyticsServiceProvider = Provider<AnalyticsService>((ref) {
  return AnalyticsService(FirebaseAnalytics.instance);
});

final firebaseAnalyticsObserverProvider = Provider<FirebaseAnalyticsObserver>(
  (ref) => FirebaseAnalyticsObserver(analytics: FirebaseAnalytics.instance),
);
