// Design Ref: §2.6 — dev/prod flavor via dart-define
enum AppFlavor { dev, prod }

class AppEnv {
  const AppEnv({
    required this.flavor,
    required this.apiBaseUrl,
  });

  final AppFlavor flavor;
  final String apiBaseUrl;

  String get apiV1Base => '$apiBaseUrl/api/v1';

  bool get isDev => flavor == AppFlavor.dev;

  static AppEnv fromEnvironment() {
    const flavorName =
        String.fromEnvironment('FLAVOR', defaultValue: 'dev');
    const apiBaseUrl = String.fromEnvironment(
      'API_BASE_URL',
      defaultValue: 'http://10.0.2.2:3001',
    );

    return AppEnv(
      flavor: flavorName == 'prod' ? AppFlavor.prod : AppFlavor.dev,
      apiBaseUrl: apiBaseUrl.replaceAll(RegExp(r'/$'), ''),
    );
  }
}
