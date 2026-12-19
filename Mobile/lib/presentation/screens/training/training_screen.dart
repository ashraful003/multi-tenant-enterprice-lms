import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/state_views.dart';
import '../../../data/datasources/remote/training_api.dart';
import '../../../data/datasources/remote/training_models.dart';
import '../../providers/training_providers.dart';

/// Courses the organisation assigns, served and tracked by the training server.
class TrainingScreen extends ConsumerWidget {
  const TrainingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboard = ref.watch(trainingDashboardProvider);
    final signedIn = dashboard.value != null;
    final appSignIn = ref.watch(trainingApiProvider).usesAppSignIn;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Company training'),
        actions: [
          if (signedIn && !appSignIn)
            IconButton(
              tooltip: 'Sign out of training',
              icon: const Icon(Icons.logout_rounded),
              onPressed: () async {
                await ref.read(trainingApiProvider).signOut();
                ref.invalidate(trainingDashboardProvider);
              },
            ),
        ],
      ),
      body: AsyncValueView<TrainingDashboard?>(
        value: dashboard,
        onRetry: () => ref.invalidate(trainingDashboardProvider),
        data: (data) => data == null
            ? (appSignIn ? const _NeedsSignIn() : const _SignIn())
            : _Courses(data),
      ),
    );
  }
}

/// Training uses the app's own sign-in, so this only shows when that has ended.
class _NeedsSignIn extends StatelessWidget {
  const _NeedsSignIn();

  @override
  Widget build(BuildContext context) => const Center(
    child: Padding(
      padding: EdgeInsets.all(AppSpacing.xl),
      child: Text(
        'Your session has ended. Sign in to the app again to see your '
        'company training.',
        textAlign: TextAlign.center,
      ),
    ),
  );
}

class _SignIn extends ConsumerStatefulWidget {
  const _SignIn();

  @override
  ConsumerState<_SignIn> createState() => _SignInState();
}

class _SignInState extends ConsumerState<_SignIn> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await ref.read(trainingApiProvider).signIn(_email.text, _password.text);
      ref.invalidate(trainingDashboardProvider);
    } on TrainingException catch (e) {
      if (mounted) context.showSnack(e.message, type: SnackType.error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.xl),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: AutofillGroup(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Sign in with your work account',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: AppSpacing.xs),
                const Text(
                  'The same email and password as on the training website.',
                ),
                const SizedBox(height: AppSpacing.lg),
                TextField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  autofillHints: const [AutofillHints.username],
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(labelText: 'Work email'),
                ),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _password,
                  obscureText: true,
                  autofillHints: const [AutofillHints.password],
                  onSubmitted: (_) => _submit(),
                  decoration: const InputDecoration(labelText: 'Password'),
                ),
                const SizedBox(height: AppSpacing.lg),
                AppButton(
                  label: 'Sign in',
                  isLoading: _busy,
                  onPressed: _submit,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Courses extends ConsumerWidget {
  const _Courses(this.data);

  final TrainingDashboard data;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sections = [
      ('Assigned to you', data.assigned),
      ('Your electives', data.electives),
      ('Available', data.available),
    ];
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(trainingDashboardProvider),
      child: ListView(
        padding: const EdgeInsets.all(AppSpacing.md),
        children: [
          if (sections.every((s) => s.$2.isEmpty))
            const Padding(
              padding: EdgeInsets.all(AppSpacing.xl),
              child: Text(
                'No training has been assigned to you yet.',
                textAlign: TextAlign.center,
              ),
            ),
          for (final (title, cards) in sections)
            if (cards.isNotEmpty) ...[
              Padding(
                padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              for (final card in cards)
                _CourseTile(
                  card,
                  enrol: identical(cards, data.available) && !card.isEnrolled,
                ),
            ],
        ],
      ),
    );
  }
}

class _CourseTile extends ConsumerWidget {
  const _CourseTile(this.card, {required this.enrol});

  final TrainingCard card;
  final bool enrol;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    Future<void> open() async {
      try {
        if (enrol) await ref.read(trainingApiProvider).enroll(card.courseId);
      } on TrainingException catch (e) {
        if (context.mounted) {
          context.showSnack(e.message, type: SnackType.error);
        }
        return;
      }
      if (!context.mounted) return;
      await context.push(AppRoutes.trainingCourse(card.courseId));
      ref.invalidate(trainingDashboardProvider);
    }

    final details = [
      if (card.isMandatory) 'Mandatory',
      if (card.status == 'completed') 'Completed',
      if (card.isOverdue)
        'Overdue'
      else if (card.dueAt != null && card.status != 'completed')
        'Due ${DateFormat.MMMd().format(card.dueAt!.toLocal())}',
    ].join(' · ');

    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: AppCard(
        onTap: open,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(card.title, style: Theme.of(context).textTheme.titleSmall),
            if (details.isNotEmpty)
              Text(details, style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: AppSpacing.xs),
            if (enrol)
              const Text('Tap to enrol')
            else
              LinearProgressIndicator(value: card.progressPct / 100),
          ],
        ),
      ),
    );
  }
}
