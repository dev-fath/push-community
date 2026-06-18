import 'package:firebase_core/firebase_core.dart';

import 'firebase_options_dev.dart' as dev;
import 'firebase_options_prod.dart' as prod;
import 'core/env.dart';

Future<FirebaseOptions> resolveFirebaseOptions() async {
  final env = AppEnv.fromEnvironment();
  switch (env.flavor) {
    case AppFlavor.prod:
      return prod.DefaultFirebaseOptions.currentPlatform;
    case AppFlavor.dev:
      return dev.DefaultFirebaseOptions.currentPlatform;
  }
}
