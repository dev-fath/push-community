import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final rootScaffoldMessengerKey = GlobalKey<ScaffoldMessengerState>();
final rootNavigatorKey = GlobalKey<NavigatorState>();

class AppSnackBar {
  static void show(String message) {
    rootScaffoldMessengerKey.currentState?.showSnackBar(
      SnackBar(content: Text(message)),
    );
  }
}

class ForegroundPushBanner extends ConsumerStatefulWidget {
  const ForegroundPushBanner({
    required this.child,
    super.key,
  });

  final Widget child;

  @override
  ConsumerState<ForegroundPushBanner> createState() =>
      _ForegroundPushBannerState();
}

class _ForegroundPushBannerState extends ConsumerState<ForegroundPushBanner> {
  String? _title;
  String? _body;
  String? _postId;

  void showBanner({
    required String title,
    required String body,
    required String postId,
  }) {
    setState(() {
      _title = title;
      _body = body;
      _postId = postId;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        widget.child,
        if (_title != null)
          Positioned(
            top: MediaQuery.paddingOf(context).top + 8,
            left: 12,
            right: 12,
            child: Material(
              elevation: 4,
              borderRadius: BorderRadius.circular(12),
              color: Theme.of(context).colorScheme.primaryContainer,
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () {
                  final postId = _postId;
                  setState(() {
                    _title = null;
                    _body = null;
                    _postId = null;
                  });
                  if (postId != null) {
                    ref.read(pendingDeeplinkProvider.notifier).state = postId;
                  }
                },
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _title!,
                        style: Theme.of(context).textTheme.titleSmall,
                      ),
                      if (_body != null) Text(_body!),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

final pendingDeeplinkProvider = StateProvider<String?>((ref) => null);

final foregroundPushBannerKey =
    GlobalKey<_ForegroundPushBannerState>();
