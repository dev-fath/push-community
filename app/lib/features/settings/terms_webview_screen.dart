import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../l10n/app_localizations.dart';
import 'settings_screen.dart' show publicConfigProvider;

class TermsWebViewScreen extends ConsumerWidget {
  const TermsWebViewScreen({required this.isPrivacy, super.key});

  final bool isPrivacy;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final configAsync = ref.watch(publicConfigProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(isPrivacy ? l10n.privacyTitle : l10n.termsTitle),
      ),
      body: configAsync.when(
        data: (config) {
          final url = isPrivacy ? config.privacyUrl : config.termsUrl;
          return LegalWebView(url: url);
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(child: Text(error.toString())),
      ),
    );
  }
}

class LegalWebView extends StatefulWidget {
  const LegalWebView({required this.url, super.key});

  final String url;

  @override
  State<LegalWebView> createState() => _LegalWebViewState();
}

class _LegalWebViewState extends State<LegalWebView> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..loadRequest(Uri.parse(widget.url));
  }

  @override
  Widget build(BuildContext context) {
    return WebViewWidget(controller: _controller);
  }
}
