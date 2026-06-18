import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/providers.dart';
import '../../l10n/app_localizations.dart';
import '../../services/foreground_push_banner.dart';
import '../../models/api_models.dart';
import 'post_detail_controller.dart';

class PostDetailScreen extends ConsumerStatefulWidget {
  const PostDetailScreen({required this.postId, super.key});

  final String postId;

  @override
  ConsumerState<PostDetailScreen> createState() => _PostDetailScreenState();
}

class _PostDetailScreenState extends ConsumerState<PostDetailScreen> {
  final _commentController = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future.microtask(
      () => ref
          .read(postDetailControllerProvider(widget.postId).notifier)
          .load(),
    );
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final state = ref.watch(postDetailControllerProvider(widget.postId));
    final isRegistered = ref.watch(isRegisteredUserProvider);

    ref.listen(postDetailControllerProvider(widget.postId), (prev, next) {
      if (next.errorMessage != null && next.errorMessage != prev?.errorMessage) {
        AppSnackBar.show(next.errorMessage!);
      }
    });

    final post = state.post;
    if (state.isLoading && post == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (post == null) {
      return Scaffold(
        appBar: AppBar(),
        body: Center(child: Text(l10n.genericError)),
      );
    }

    final readOnly = post.commentsReadOnly;

    return Scaffold(
      appBar: AppBar(title: Text(post.title)),
      body: Column(
        children: [
          if (readOnly)
            MaterialBanner(
              content: Text(l10n.commentArchivedBanner),
              actions: const [SizedBox.shrink()],
            ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  post.title,
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                const SizedBox(height: 16),
                Text(post.body),
                const Divider(height: 32),
                ...state.comments.map(
                  (comment) => _CommentTile(
                    comment: comment,
                    onEdit: () => _editComment(context, comment),
                    onDelete: () => ref
                        .read(postDetailControllerProvider(widget.postId).notifier)
                        .deleteComment(comment.id),
                    onReport: () => ref
                        .read(postDetailControllerProvider(widget.postId).notifier)
                        .reportComment(comment.id),
                  ),
                ),
              ],
            ),
          ),
          if (!readOnly) _buildComposer(context, l10n, isRegistered, state.isSubmitting),
        ],
      ),
    );
  }

  Widget _buildComposer(
    BuildContext context,
    AppLocalizations l10n,
    bool isRegistered,
    bool isSubmitting,
  ) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _commentController,
                maxLength: 200,
                enabled: isRegistered && !isSubmitting,
                decoration: InputDecoration(
                  hintText: isRegistered
                      ? l10n.commentHint
                      : l10n.commentLoginRequired,
                  counterText: '',
                ),
              ),
            ),
            if (!isRegistered)
              TextButton(
                onPressed: () => context.push('/auth'),
                child: Text(l10n.loginTitle),
              )
            else
              IconButton(
                onPressed: isSubmitting
                    ? null
                    : () async {
                        final text = _commentController.text.trim();
                        if (text.isEmpty) return;
                        final ok = await ref
                            .read(postDetailControllerProvider(widget.postId).notifier)
                            .createComment(text);
                        if (ok && mounted) {
                          _commentController.clear();
                        }
                      },
                icon: const Icon(Icons.send),
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _editComment(BuildContext context, CommentPublic comment) async {
    final l10n = AppLocalizations.of(context)!;
    final controller = TextEditingController(text: comment.content ?? '');
    final result = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.edit),
        content: TextField(
          controller: controller,
          maxLength: 200,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(l10n.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, controller.text.trim()),
            child: Text(l10n.save),
          ),
        ],
      ),
    );
    if (result == null || result.isEmpty || !mounted) return;
    await ref
        .read(postDetailControllerProvider(widget.postId).notifier)
        .updateComment(comment.id, result);
  }
}

class _CommentTile extends StatelessWidget {
  const _CommentTile({
    required this.comment,
    required this.onEdit,
    required this.onDelete,
    required this.onReport,
  });

  final CommentPublic comment;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback onReport;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    comment.userDisplayName,
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                ),
                if (comment.isEdited)
                  Text(
                    l10n.editedBadge,
                    style: Theme.of(context).textTheme.labelSmall,
                  ),
              ],
            ),
            const SizedBox(height: 4),
            Text(comment.displayText('')),
            if (comment.actions.canEdit ||
                comment.actions.canDelete ||
                comment.actions.canReport)
              Wrap(
                spacing: 8,
                children: [
                  if (comment.actions.canEdit)
                    TextButton(onPressed: onEdit, child: Text(l10n.edit)),
                  if (comment.actions.canDelete)
                    TextButton(onPressed: onDelete, child: Text(l10n.delete)),
                  if (comment.actions.canReport)
                    TextButton(onPressed: onReport, child: Text(l10n.report)),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
