// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Korean (`ko`).
class AppLocalizationsKo extends AppLocalizations {
  AppLocalizationsKo([String locale = 'ko']) : super(locale);

  @override
  String get appTitle => 'Push Community';

  @override
  String get feedTitle => '공지';

  @override
  String get settingsTitle => '설정';

  @override
  String get loginTitle => '로그인';

  @override
  String get onboardingTitle => '시작하기';

  @override
  String get onboardingPushConsent => '푸시 알림 수신 동의';

  @override
  String get onboardingPushConsentDesc => '새 공지가 올라오면 알림을 받습니다.';

  @override
  String get onboardingTermsAgree => '이용약관 및 개인정보처리방침에 동의합니다.';

  @override
  String get onboardingContinue => '시작하기';

  @override
  String get termsTitle => '이용약관';

  @override
  String get privacyTitle => '개인정보처리방침';

  @override
  String get pullToRefresh => '당겨서 새로고침';

  @override
  String get emptyFeed => '등록된 공지가 없습니다.';

  @override
  String get errorOffline => '네트워크 연결을 확인해 주세요.';

  @override
  String get retry => '다시 시도';

  @override
  String get commentHint => '댓글을 입력하세요 (200자)';

  @override
  String get commentLoginRequired => '댓글을 작성하려면 로그인해 주세요.';

  @override
  String get commentArchivedBanner => '보관된 게시글입니다. 댓글은 열람만 가능합니다.';

  @override
  String get editedBadge => '수정됨';

  @override
  String get report => '신고';

  @override
  String get edit => '수정';

  @override
  String get delete => '삭제';

  @override
  String get save => '저장';

  @override
  String get cancel => '취소';

  @override
  String get loginGoogle => 'Google로 계속하기';

  @override
  String get loginApple => 'Apple로 계속하기';

  @override
  String get logout => '로그아웃';

  @override
  String get deleteAccount => '회원 탈퇴';

  @override
  String get deleteAccountConfirm => '탈퇴하면 토큰과 설정이 삭제됩니다. 계속하시겠습니까?';

  @override
  String get pushConsent => '푸시 알림';

  @override
  String get termsReacceptTitle => '약관 업데이트';

  @override
  String get termsReacceptBody => '약관이 변경되었습니다. 계속 이용하려면 동의해 주세요.';

  @override
  String get termsReacceptAgree => '동의하고 계속';

  @override
  String get archivedPostToast => '보관된 게시글입니다.';

  @override
  String get reportSuccess => '신고가 접수되었습니다.';

  @override
  String get deleteSuccess => '삭제되었습니다.';

  @override
  String get genericError => '오류가 발생했습니다.';
}
