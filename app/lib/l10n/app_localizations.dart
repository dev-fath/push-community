import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ko.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('ko')];

  /// No description provided for @appTitle.
  ///
  /// In ko, this message translates to:
  /// **'Push Community'**
  String get appTitle;

  /// No description provided for @feedTitle.
  ///
  /// In ko, this message translates to:
  /// **'공지'**
  String get feedTitle;

  /// No description provided for @settingsTitle.
  ///
  /// In ko, this message translates to:
  /// **'설정'**
  String get settingsTitle;

  /// No description provided for @loginTitle.
  ///
  /// In ko, this message translates to:
  /// **'로그인'**
  String get loginTitle;

  /// No description provided for @onboardingTitle.
  ///
  /// In ko, this message translates to:
  /// **'시작하기'**
  String get onboardingTitle;

  /// No description provided for @onboardingPushConsent.
  ///
  /// In ko, this message translates to:
  /// **'푸시 알림 수신 동의'**
  String get onboardingPushConsent;

  /// No description provided for @onboardingPushConsentDesc.
  ///
  /// In ko, this message translates to:
  /// **'새 공지가 올라오면 알림을 받습니다.'**
  String get onboardingPushConsentDesc;

  /// No description provided for @onboardingTermsAgree.
  ///
  /// In ko, this message translates to:
  /// **'이용약관 및 개인정보처리방침에 동의합니다.'**
  String get onboardingTermsAgree;

  /// No description provided for @onboardingContinue.
  ///
  /// In ko, this message translates to:
  /// **'시작하기'**
  String get onboardingContinue;

  /// No description provided for @termsTitle.
  ///
  /// In ko, this message translates to:
  /// **'이용약관'**
  String get termsTitle;

  /// No description provided for @privacyTitle.
  ///
  /// In ko, this message translates to:
  /// **'개인정보처리방침'**
  String get privacyTitle;

  /// No description provided for @pullToRefresh.
  ///
  /// In ko, this message translates to:
  /// **'당겨서 새로고침'**
  String get pullToRefresh;

  /// No description provided for @emptyFeed.
  ///
  /// In ko, this message translates to:
  /// **'등록된 공지가 없습니다.'**
  String get emptyFeed;

  /// No description provided for @errorOffline.
  ///
  /// In ko, this message translates to:
  /// **'네트워크 연결을 확인해 주세요.'**
  String get errorOffline;

  /// No description provided for @retry.
  ///
  /// In ko, this message translates to:
  /// **'다시 시도'**
  String get retry;

  /// No description provided for @commentHint.
  ///
  /// In ko, this message translates to:
  /// **'댓글을 입력하세요 (200자)'**
  String get commentHint;

  /// No description provided for @commentLoginRequired.
  ///
  /// In ko, this message translates to:
  /// **'댓글을 작성하려면 로그인해 주세요.'**
  String get commentLoginRequired;

  /// No description provided for @commentArchivedBanner.
  ///
  /// In ko, this message translates to:
  /// **'보관된 게시글입니다. 댓글은 열람만 가능합니다.'**
  String get commentArchivedBanner;

  /// No description provided for @editedBadge.
  ///
  /// In ko, this message translates to:
  /// **'수정됨'**
  String get editedBadge;

  /// No description provided for @report.
  ///
  /// In ko, this message translates to:
  /// **'신고'**
  String get report;

  /// No description provided for @edit.
  ///
  /// In ko, this message translates to:
  /// **'수정'**
  String get edit;

  /// No description provided for @delete.
  ///
  /// In ko, this message translates to:
  /// **'삭제'**
  String get delete;

  /// No description provided for @save.
  ///
  /// In ko, this message translates to:
  /// **'저장'**
  String get save;

  /// No description provided for @cancel.
  ///
  /// In ko, this message translates to:
  /// **'취소'**
  String get cancel;

  /// No description provided for @loginGoogle.
  ///
  /// In ko, this message translates to:
  /// **'Google로 계속하기'**
  String get loginGoogle;

  /// No description provided for @loginApple.
  ///
  /// In ko, this message translates to:
  /// **'Apple로 계속하기'**
  String get loginApple;

  /// No description provided for @logout.
  ///
  /// In ko, this message translates to:
  /// **'로그아웃'**
  String get logout;

  /// No description provided for @deleteAccount.
  ///
  /// In ko, this message translates to:
  /// **'회원 탈퇴'**
  String get deleteAccount;

  /// No description provided for @deleteAccountConfirm.
  ///
  /// In ko, this message translates to:
  /// **'탈퇴하면 토큰과 설정이 삭제됩니다. 계속하시겠습니까?'**
  String get deleteAccountConfirm;

  /// No description provided for @pushConsent.
  ///
  /// In ko, this message translates to:
  /// **'푸시 알림'**
  String get pushConsent;

  /// No description provided for @termsReacceptTitle.
  ///
  /// In ko, this message translates to:
  /// **'약관 업데이트'**
  String get termsReacceptTitle;

  /// No description provided for @termsReacceptBody.
  ///
  /// In ko, this message translates to:
  /// **'약관이 변경되었습니다. 계속 이용하려면 동의해 주세요.'**
  String get termsReacceptBody;

  /// No description provided for @termsReacceptAgree.
  ///
  /// In ko, this message translates to:
  /// **'동의하고 계속'**
  String get termsReacceptAgree;

  /// No description provided for @archivedPostToast.
  ///
  /// In ko, this message translates to:
  /// **'보관된 게시글입니다.'**
  String get archivedPostToast;

  /// No description provided for @reportSuccess.
  ///
  /// In ko, this message translates to:
  /// **'신고가 접수되었습니다.'**
  String get reportSuccess;

  /// No description provided for @deleteSuccess.
  ///
  /// In ko, this message translates to:
  /// **'삭제되었습니다.'**
  String get deleteSuccess;

  /// No description provided for @genericError.
  ///
  /// In ko, this message translates to:
  /// **'오류가 발생했습니다.'**
  String get genericError;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['ko'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ko':
      return AppLocalizationsKo();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
