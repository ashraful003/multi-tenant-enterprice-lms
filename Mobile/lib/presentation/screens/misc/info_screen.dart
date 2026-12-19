import 'package:flutter/material.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../widgets/app_header.dart';

class InfoScreen extends StatelessWidget {
  const InfoScreen({super.key, required this.page});

  final InfoPage page;

  (String, List<(String, String)>) get _content => switch (page) {
    InfoPage.about => (
      'About ${AppConstants.appName}',
      [
        (
          'Our mission',
          '${AppConstants.appName} (প্রশিক্ষণ, “training”) helps '
              'professionals and students across Bangladesh build job-ready '
              'skills through structured, practical training.',
        ),
        (
          'What you can do',
          'Browse courses by category, follow lessons step by step, test '
              'yourself with knowledge checks, track progress and earn '
              'certificates of completion.',
        ),
        (
          'This version',
          'Version ${AppConstants.appVersion} is a design preview that works '
              'fully offline. All data is stored on your device.',
        ),
      ],
    ),
    InfoPage.privacy => (
      'Privacy Policy',
      [
        (
          'Data we store',
          'Your profile, learning progress, bookmarks, notifications and '
              'certificates are stored locally on this device only.',
        ),
        (
          'Passwords',
          'Passwords are never stored in plain text. They are salted and '
              'hashed before being saved.',
        ),
        (
          'Sharing',
          'This version does not send any data to a server or third party.',
        ),
        (
          'Your control',
          'You can erase everything at any time from Settings → Clear local '
              'data.',
        ),
      ],
    ),
    InfoPage.terms => (
      'Terms & Conditions',
      [
        (
          'Using Proshikhon',
          'Use the app for personal learning and professional development. '
              'Course content is provided for educational purposes.',
        ),
        (
          'Certificates',
          'Certificates in this offline version are issued on your device '
              'and are not yet verifiable online.',
        ),
        (
          'Changes',
          'These terms may be updated as new features and online services '
              'are introduced.',
        ),
      ],
    ),
    InfoPage.help => (
      'Help Center',
      [
        (
          'Getting started',
          'Open the Courses tab, choose a course and tap “Enroll & Start '
              'Learning”. Your progress is saved automatically.',
        ),
        (
          'Earning certificates',
          'Complete every lesson and pass the final knowledge check with '
              '${AppConstants.passingQuizScore}% or more.',
        ),
        (
          'Learning offline',
          'Tap the download icon on a course or lesson, or use Offline '
              'Learning → Download More Courses. Downloads keep working '
              'without internet.',
        ),
        ('Contact', 'Email us at ${AppConstants.supportEmail}.'),
      ],
    ),
    InfoPage.faq => (
      'FAQ',
      [
        (
          'Do I need internet to learn?',
          'No. Everything is stored on your device, and downloaded courses '
              'open offline from Offline Learning.',
        ),
        (
          'How is my progress saved?',
          'Each finished lesson and quiz is saved automatically on this '
              'device. See it any time in the Progress tab.',
        ),
        (
          'How do I get a certificate?',
          'Complete every lesson in a course and pass the final knowledge '
              'check with ${AppConstants.passingQuizScore}% or more.',
        ),
        (
          'Can I change my organization?',
          'Open Settings → Linked Organization to see the organization your '
              'account belongs to. To move to another one, contact your '
              'administrator.',
        ),
        (
          'How do I free up storage?',
          'Use Offline Learning → Manage Storage, or turn on “Auto-delete '
              'watched offline content” in Settings.',
        ),
      ],
    ),
  };

  @override
  Widget build(BuildContext context) {
    final (title, sections) = _content;
    return Scaffold(
      appBar: SimpleAppBar(title: title),
      body: ListView(
        padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
        children: [
          ResponsiveCenter(
            maxWidth: 720,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (page == InfoPage.about) ...[
                  const SizedBox(height: AppSpacing.md),
                  const Center(
                    child: ProshikhonLogo(markSize: 44, vertical: true),
                  ),
                  const SizedBox(height: AppSpacing.xl),
                ],
                for (final (heading, body) in sections) ...[
                  AppCard(
                    elevated: false,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(heading, style: context.text.titleMedium),
                        const SizedBox(height: AppSpacing.xs),
                        Text(body, style: context.text.bodyMedium),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                ],
                const SizedBox(height: AppSpacing.md),
                Text(
                  '© ${DateTime.now().year} ${AppConstants.appName} · '
                  'Version ${AppConstants.appVersion}',
                  style: context.text.bodySmall,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
