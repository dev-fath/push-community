import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/app_preferences.dart';
import '../../features/auth/auth_repository.dart';
import '../../l10n/app_localizations.dart';
import '../../repositories/user_api_repository.dart';
import '../../services/foreground_push_banner.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.loginTitle)),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FilledButton.icon(
              onPressed: _loading ? null : () => _signInGoogle(),
              icon: const Icon(Icons.login),
              label: Text(l10n.loginGoogle),
            ),
            if (Platform.isIOS) ...[
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: _loading ? null : () => _signInApple(),
                icon: const Icon(Icons.apple),
                label: Text(l10n.loginApple),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _signInGoogle() async {
    await _runSignIn(() => ref.read(authRepositoryProvider).signInWithGoogle());
  }

  Future<void> _signInApple() async {
    await _runSignIn(() => ref.read(authRepositoryProvider).signInWithApple());
  }

  // Plan SC: FR-04 + FR-23 — social login requires terms acceptance
  Future<void> _syncTermsAfterLogin() async {
    final config = await ref.read(configRepositoryProvider).fetchConfig();
    try {
      final settings = await ref.read(settingsRepositoryProvider).fetchSettings();
      if (settings.termsVersion != config.termsVersion) {
        await ref
            .read(settingsRepositoryProvider)
            .acceptTerms(config.termsVersion);
      }
    } catch (_) {
      await ref
          .read(settingsRepositoryProvider)
          .acceptTerms(config.termsVersion);
    }
    await ref
        .read(appPreferencesProvider)
        .setLocalTermsVersion(config.termsVersion);
  }

  Future<void> _runSignIn(Future<void> Function() action) async {
    setState(() => _loading = true);
    try {
      await action();
      await _syncTermsAfterLogin();
      if (mounted) context.pop();
    } catch (error) {
      if (mounted) AppSnackBar.show(error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}
