import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/widgets/state_views.dart';
import '../../widgets/app_header.dart';

class NotFoundScreen extends StatelessWidget {
  const NotFoundScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const SimpleAppBar(),
      body: EmptyView(
        icon: Icons.explore_off_outlined,
        title: 'Page not found',
        message: 'The page you are looking for does not exist or was moved.',
        actionLabel: 'Go Home',
        onAction: () => context.go(AppRoutes.home),
      ),
    );
  }
}
