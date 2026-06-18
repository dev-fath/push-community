import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/app_preferences.dart';
import '../../features/auth/auth_repository.dart';
import '../../l10n/app_localizations.dart';
import '../../repositories/user_api_repository.dart';
import '../../services/fcm_service.dart';
import '../../services/foreground_push_banner.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  bool _pushConsent = false;
  bool _termsAccepted = false;
  bool _isSubmitting = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.onboardingTitle)),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SwitchListTile(
              title: Text(l10n.onboardingPushConsent),
              subtitle: Text(l10n.onboardingPushConsentDesc),
              value: _pushConsent,
              onChanged: (value) => setState(() => _pushConsent = value),
            ),
            CheckboxListTile(
              value: _termsAccepted,
              onChanged: (value) =>
                  setState(() => _termsAccepted = value ?? false),
              title: Text(l10n.onboardingTermsAgree),
              subtitle: Wrap(
                spacing: 8,
                children: [
                  TextButton(
                    onPressed: () => context.push('/terms'),
                    child: Text(l10n.termsTitle),
                  ),
                  TextButton(
                    onPressed: () => context.push('/privacy'),
                    child: Text(l10n.privacyTitle),
                  ),
                ],
              ),
            ),
            const Spacer(),
            FilledButton(
              onPressed: !_termsAccepted || _isSubmitting ? null : _complete,
              child: _isSubmitting
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Text(l10n.onboardingContinue),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _complete() async {
    setState(() => _isSubmitting = true);
    try {
      final authRepo = ref.read(authRepositoryProvider);
      await authRepo.ensureAnonymousSession();

      final config = await ref.read(configRepositoryProvider).fetchConfig();
      final prefs = ref.read(appPreferencesProvider);
      await prefs.setLocalTermsVersion(config.termsVersion);
      await prefs.setPushConsent(_pushConsent);
      await prefs.setOnboardingCompleted(true);

      final fcm = ref.read(fcmServiceProvider);
      if (_pushConsent) {
        final granted = await fcm.requestPermission();
        if (granted) {
          final token = await fcm.getToken();
          if (token != null) {
            await fcm.registerToken(token: token, pushConsent: true);
            await fcm.syncConsent(
              pushConsent: true,
              version: config.termsVersion,
            );
          }
        }
      }

      if (!mounted) return;
      context.go('/');
    } catch (error) {
      if (mounted) {
        AppSnackBar.show(error.toString());
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }
}
