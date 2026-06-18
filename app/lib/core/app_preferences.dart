import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AppPreferences {
  AppPreferences(this._prefs);

  final SharedPreferences _prefs;

  static const onboardingCompletedKey = 'onboarding_completed';
  static const localTermsVersionKey = 'local_terms_version';
  static const pushConsentKey = 'push_consent';

  bool get onboardingCompleted =>
      _prefs.getBool(onboardingCompletedKey) ?? false;

  Future<void> setOnboardingCompleted(bool value) =>
      _prefs.setBool(onboardingCompletedKey, value);

  String? get localTermsVersion => _prefs.getString(localTermsVersionKey);

  Future<void> setLocalTermsVersion(String version) =>
      _prefs.setString(localTermsVersionKey, version);

  bool get pushConsent => _prefs.getBool(pushConsentKey) ?? false;

  Future<void> setPushConsent(bool value) => _prefs.setBool(pushConsentKey, value);
}

final sharedPreferencesProvider = Provider<SharedPreferences>((ref) {
  throw UnimplementedError('SharedPreferences must be overridden in main()');
});

final appPreferencesProvider = Provider<AppPreferences>((ref) {
  return AppPreferences(ref.watch(sharedPreferencesProvider));
});
