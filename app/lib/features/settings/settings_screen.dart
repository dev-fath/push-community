import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/app_preferences.dart';
import '../../core/providers.dart';
import '../../features/auth/auth_repository.dart';
import '../../l10n/app_localizations.dart';
import '../../repositories/user_api_repository.dart';
import '../../services/fcm_service.dart';
import '../../services/foreground_push_banner.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _pushConsent = false;

  @override
  void initState() {
    super.initState();
    _pushConsent = ref.read(appPreferencesProvider).pushConsent;
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final isRegistered = ref.watch(isRegisteredUserProvider);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.settingsTitle)),
      body: ListView(
        children: [
          SwitchListTile(
            title: Text(l10n.pushConsent),
            value: _pushConsent,
            onChanged: _updatePushConsent,
          ),
          ListTile(
            title: Text(l10n.termsTitle),
            onTap: () => context.push('/terms'),
          ),
          ListTile(
            title: Text(l10n.privacyTitle),
            onTap: () => context.push('/privacy'),
          ),
          if (!isRegistered)
            ListTile(
              title: Text(l10n.loginTitle),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/auth'),
            ),
          if (isRegistered)
            ListTile(
              title: Text(l10n.logout),
              onTap: () async {
                await ref.read(authRepositoryProvider).signOut();
                await ref.read(authRepositoryProvider).ensureAnonymousSession();
                if (context.mounted) context.pop();
              },
            ),
          if (isRegistered)
            ListTile(
              title: Text(
                l10n.deleteAccount,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
              onTap: _deleteAccount,
            ),
        ],
      ),
    );
  }

  Future<void> _updatePushConsent(bool value) async {
    setState(() => _pushConsent = value);
    await ref.read(appPreferencesProvider).setPushConsent(value);

    final fcm = ref.read(fcmServiceProvider);
    if (value) {
      final granted = await fcm.requestPermission();
      if (!granted) {
        setState(() => _pushConsent = false);
        await ref.read(appPreferencesProvider).setPushConsent(false);
        return;
      }
    }

    final token = await fcm.getToken();
    if (token != null) {
      await fcm.registerToken(token: token, pushConsent: value);
    }
    final config = await ref.read(configRepositoryProvider).fetchConfig();
    await fcm.syncConsent(pushConsent: value, version: config.termsVersion);
  }

  Future<void> _deleteAccount() async {
    final l10n = AppLocalizations.of(context)!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.deleteAccount),
        content: Text(l10n.deleteAccountConfirm),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(l10n.deleteAccount),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    try {
      await ref.read(settingsRepositoryProvider).deleteAccount();
      await ref.read(authRepositoryProvider).signOut();
      await ref.read(authRepositoryProvider).ensureAnonymousSession();
      if (mounted) context.go('/');
    } catch (error) {
      if (mounted) AppSnackBar.show(error.toString());
    }
  }
}

final publicConfigProvider = FutureProvider((ref) {
  return ref.watch(configRepositoryProvider).fetchConfig();
});
