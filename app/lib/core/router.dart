import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/app_preferences.dart';
import '../features/auth/auth_screen.dart';
import '../features/feed/feed_screen.dart';
import '../features/onboarding/onboarding_screen.dart';
import '../features/onboarding/terms_reaccept_screen.dart';
import '../features/post_detail/post_detail_screen.dart';
import '../features/settings/settings_screen.dart';
import '../features/settings/terms_webview_screen.dart';

// Design Ref: §5.1 — Flutter IA routes
final routerProvider = Provider<GoRouter>((ref) {
  final prefs = ref.watch(appPreferencesProvider);

  return GoRouter(
    navigatorKey: rootNavigatorKey,
    initialLocation: prefs.onboardingCompleted ? '/' : '/onboarding',
    routes: [
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/terms-reaccept',
        builder: (context, state) => const TermsReacceptScreen(),
      ),
      GoRoute(
        path: '/',
        builder: (context, state) => const FeedScreen(),
      ),
      GoRoute(
        path: '/posts/:id',
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return PostDetailScreen(postId: id);
        },
      ),
      GoRoute(
        path: '/auth',
        builder: (context, state) => const AuthScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/terms',
        builder: (context, state) => const TermsWebViewScreen(isPrivacy: false),
      ),
      GoRoute(
        path: '/privacy',
        builder: (context, state) => const TermsWebViewScreen(isPrivacy: true),
      ),
    ],
  );
});

final rootNavigatorKey = GlobalKey<NavigatorState>();
