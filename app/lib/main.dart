import 'dart:async';
import 'dart:ui';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'core/app_preferences.dart';
import 'core/env.dart';
import 'core/router.dart';
import 'firebase_options_loader.dart';
import 'l10n/app_localizations.dart';
import 'repositories/user_api_repository.dart';
import 'services/analytics_service.dart';
import 'services/fcm_service.dart';
import 'services/foreground_push_banner.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final env = AppEnv.fromEnvironment();
  final prefs = await SharedPreferences.getInstance();

  await Firebase.initializeApp(options: await resolveFirebaseOptions());

  FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;
  PlatformDispatcher.instance.onError = (error, stack) {
    FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
    return true;
  };

  runApp(
    ProviderScope(
      overrides: [
        sharedPreferencesProvider.overrideWithValue(prefs),
      ],
      child: PushCommunityApp(env: env),
    ),
  );
}

class PushCommunityApp extends ConsumerStatefulWidget {
  const PushCommunityApp({required this.env, super.key});

  final AppEnv env;

  @override
  ConsumerState<PushCommunityApp> createState() => _PushCommunityAppState();
}

class _PushCommunityAppState extends ConsumerState<PushCommunityApp> {
  @override
  void initState() {
    super.initState();
    Future.microtask(_bootstrap);
  }

  Future<void> _bootstrap() async {
    await ref.read(fcmServiceProvider).initialize(ref);
    await _checkTermsVersion();
  }

  Future<void> _handleDeeplink(String postId) async {
    ref.read(pendingDeeplinkProvider.notifier).state = null;
    try {
      final post = await ref.read(postRepositoryProvider).fetchPost(postId);
      await ref.read(analyticsServiceProvider).logPostView(postId, post.status);
      if (!mounted) return;
      if (post.isArchived) {
        AppSnackBar.show('보관된 게시글입니다.');
        ref.read(routerProvider).go('/');
        return;
      }
      ref.read(routerProvider).go('/posts/$postId');
    } catch (_) {
      if (mounted) ref.read(routerProvider).go('/');
    }
  }

  Future<void> _checkTermsVersion() async {
    try {
      final config = await ref.read(configRepositoryProvider).fetchConfig();
      final localVersion = ref.read(appPreferencesProvider).localTermsVersion;
      if (localVersion != null && localVersion != config.termsVersion) {
        ref.read(routerProvider).go('/terms-reaccept');
      }
    } catch (_) {
      // offline — skip reaccept until network available
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<String?>(pendingDeeplinkProvider, (prev, next) {
      if (next != null) {
        unawaited(_handleDeeplink(next));
      }
    });

    final router = ref.watch(routerProvider);

    return MaterialApp.router(
      title: 'Push Community',
      scaffoldMessengerKey: rootScaffoldMessengerKey,
      locale: const Locale('ko'),
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2563EB)),
        useMaterial3: true,
      ),
      routerConfig: router,
      builder: (context, child) {
        return ForegroundPushBanner(
          key: foregroundPushBannerKey,
          child: child ?? const SizedBox.shrink(),
        );
      },
    );
  }
}
