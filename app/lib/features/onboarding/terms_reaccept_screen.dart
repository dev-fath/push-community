import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/app_preferences.dart';
import '../../core/providers.dart';
import '../../l10n/app_localizations.dart';
import '../../repositories/user_api_repository.dart';
import '../../services/foreground_push_banner.dart';

class TermsReacceptScreen extends ConsumerStatefulWidget {
  const TermsReacceptScreen({super.key});

  @override
  ConsumerState<TermsReacceptScreen> createState() =>
      _TermsReacceptScreenState();
}

class _TermsReacceptScreenState extends ConsumerState<TermsReacceptScreen> {
  bool _accepted = false;
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                l10n.termsReacceptTitle,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 12),
              Text(l10n.termsReacceptBody),
              const SizedBox(height: 24),
              CheckboxListTile(
                value: _accepted,
                onChanged: (value) =>
                    setState(() => _accepted = value ?? false),
                title: Text(l10n.onboardingTermsAgree),
              ),
              const Spacer(),
              FilledButton(
                onPressed: !_accepted || _loading ? null : _accept,
                child: Text(l10n.termsReacceptAgree),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _accept() async {
    setState(() => _loading = true);
    try {
      final config = await ref.read(configRepositoryProvider).fetchConfig();
      final isRegistered = ref.read(isRegisteredUserProvider);
      if (isRegistered) {
        await ref
            .read(settingsRepositoryProvider)
            .acceptTerms(config.termsVersion);
      }
      await ref
          .read(appPreferencesProvider)
          .setLocalTermsVersion(config.termsVersion);
      if (mounted) context.go('/');
    } catch (error) {
      if (mounted) AppSnackBar.show(error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}
