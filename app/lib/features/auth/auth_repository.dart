import 'dart:io';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

import '../../core/providers.dart';
import '../../repositories/user_api_repository.dart';

// Design Ref: §2.4.3 — Anonymous merge on social login
class AuthRepository {
  AuthRepository(
    this._auth,
    this._mergeRepository,
  );

  final FirebaseAuth _auth;
  final AuthMergeRepository _mergeRepository;

  User? get currentUser => _auth.currentUser;

  Stream<User?> authStateChanges() => _auth.authStateChanges();

  Future<User?> ensureAnonymousSession() async {
    if (_auth.currentUser != null) {
      return _auth.currentUser;
    }
    final credential = await _auth.signInAnonymously();
    return credential.user;
  }

  Future<UserCredential> signInWithGoogle() async {
    final googleUser = await GoogleSignIn().signIn();
    if (googleUser == null) {
      throw StateError('Google sign-in cancelled');
    }
    final googleAuth = await googleUser.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );
    return _signInAndMerge(credential);
  }

  Future<UserCredential> signInWithApple() async {
    final appleCredential = await SignInWithApple.getAppleIDCredential(
      scopes: [
        AppleIDAuthorizationScopes.email,
        AppleIDAuthorizationScopes.fullName,
      ],
    );
    final oauthCredential = OAuthProvider('apple.com').credential(
      idToken: appleCredential.identityToken,
      accessToken: appleCredential.authorizationCode,
    );
    return _signInAndMerge(oauthCredential);
  }

  Future<UserCredential> _signInAndMerge(AuthCredential credential) async {
    final previousAnonymousUid =
        _auth.currentUser?.isAnonymous == true ? _auth.currentUser!.uid : null;

    final result = await _auth.signInWithCredential(credential);

    if (previousAnonymousUid != null &&
        previousAnonymousUid != result.user?.uid) {
      await _mergeRepository.mergeAnonymous(fromUid: previousAnonymousUid);
    }

    return result;
  }

  Future<void> signOut() => _auth.signOut();
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    ref.watch(firebaseAuthProvider),
    ref.watch(authMergeRepositoryProvider),
  );
});

String currentPlatformName() {
  if (Platform.isIOS) return 'ios';
  if (Platform.isAndroid) return 'android';
  return 'android';
}
