import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/app_settings.dart';
import '../../../domain/entities/user.dart';
import '../../controllers/auth_controller.dart';
import '../../controllers/settings_controller.dart';
import '../../widgets/user_avatar.dart';
import '../home/widgets/home_header.dart';

class EditProfileScreen extends ConsumerWidget {
  const EditProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: user == null ? const LoadingView() : _EditForm(user: user),
      ),
    );
  }
}

class _EditForm extends ConsumerStatefulWidget {
  const _EditForm({required this.user});

  final AppUser user;

  @override
  ConsumerState<_EditForm> createState() => _EditFormState();
}

class _EditFormState extends ConsumerState<_EditForm> {
  final _formKey = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.user.fullName);
  late final _email = TextEditingController(text: widget.user.email);
  late final _phone = TextEditingController(text: widget.user.phone);
  late final _employeeId = TextEditingController(text: widget.user.employeeId);
  late final _organization = TextEditingController(
    text: widget.user.organization,
  );
  late final _department = TextEditingController(text: widget.user.department);
  late final _jobTitle = TextEditingController(text: widget.user.jobTitle);
  late final _location = TextEditingController(text: widget.user.location);

  late Uint8List? _photo = widget.user.photo;
  late AppLanguage _language = ref.read(settingsControllerProvider).language;
  late LearningPreferences _prefs = ref
      .read(settingsControllerProvider)
      .learningPreferences;
  bool _saving = false;

  @override
  void dispose() {
    for (final c in [
      _name,
      _email,
      _phone,
      _employeeId,
      _organization,
      _department,
      _jobTitle,
      _location,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  void _close() =>
      context.canPop() ? context.pop() : context.go(AppRoutes.settings);

  Future<void> _changePhoto() async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      showDragHandle: true,
      builder: (sheet) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Choose from Gallery'),
              onTap: () => Navigator.pop(sheet, ImageSource.gallery),
            ),
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: const Text('Take a Photo'),
              onTap: () => Navigator.pop(sheet, ImageSource.camera),
            ),
            const SizedBox(height: AppSpacing.sm),
          ],
        ),
      ),
    );
    if (source == null) return;
    try {
      final file = await ImagePicker().pickImage(
        source: source,
        maxWidth: 512,
        maxHeight: 512,
        imageQuality: 85,
        preferredCameraDevice: CameraDevice.front,
      );
      if (file == null) return;
      await _savePhoto(await file.readAsBytes());
    } on PlatformException catch (e) {
      debugPrint('Change Photo failed: ${e.code} ${e.message}');
      if (!mounted) return;
      context.showSnack(switch (e.code) {
        'camera_access_denied' =>
          'Camera permission is off. Allow it in the phone Settings.',
        'photo_access_denied' =>
          'Photo permission is off. Allow it in the phone Settings.',
        'no_available_camera' => 'No camera app was found on this phone.',
        _ => 'Could not open the photo. Please try again.',
      }, type: SnackType.error);
    } on MissingPluginException {
      debugPrint('Change Photo failed: image_picker is not registered');
      if (mounted) {
        context.showSnack(
          'Please close and reopen the app, then try again.',
          type: SnackType.error,
        );
      }
    } catch (e, st) {
      debugPrint('Change Photo failed: $e\n$st');
      if (mounted) {
        context.showSnack(
          'Could not open the photo. Please try again.',
          type: SnackType.error,
        );
      }
    }
  }

  Future<void> _savePhoto(Uint8List? bytes) async {
    final previous = _photo;
    setState(() => _photo = bytes);
    try {
      final current = ref.read(currentUserProvider) ?? widget.user;
      await ref
          .read(authControllerProvider.notifier)
          .updateProfile(
            current.copyWith(photo: bytes, removePhoto: bytes == null),
          );
      if (!mounted) return;
      context.showSnack(
        bytes == null ? 'Profile photo removed' : 'Profile photo updated',
        type: SnackType.success,
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _photo = previous);
      context.showSnack(messageFromError(e), type: SnackType.error);
    }
  }

  Future<void> _recoverLostPhoto() async {
    try {
      final lost = await ImagePicker().retrieveLostData();
      final file = lost.file ?? lost.files?.firstOrNull;
      if (file != null && mounted) await _savePhoto(await file.readAsBytes());
    } catch (_) {
    }
  }

  @override
  void initState() {
    super.initState();
    if (defaultTargetPlatform == TargetPlatform.android) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _recoverLostPhoto());
    }
  }

  Future<void> _save() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      await ref
          .read(authControllerProvider.notifier)
          .updateProfile(
            widget.user.copyWith(
              fullName: _name.text.trim(),
              email: _email.text.trim().toLowerCase(),
              phone: Validators.normalizePhone(_phone.text),
              employeeId: _employeeId.text.trim(),
              organization: _organization.text.trim(),
              department: _department.text.trim(),
              jobTitle: _jobTitle.text.trim(),
              location: _location.text.trim(),
              photo: _photo,
              removePhoto: _photo == null,
            ),
          );
      final settings = ref.read(settingsControllerProvider.notifier);
      if (_language != ref.read(settingsControllerProvider).language) {
        await settings.setLanguage(_language);
      }
      await settings.updateLearningPreferences(_prefs);
      if (!mounted) return;
      context.showSnack('Profile updated', type: SnackType.success);
      _close();
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    const gap = SizedBox(height: AppSpacing.sm);
    const rowGap = SizedBox(height: AppSpacing.sm);

    Widget pair(Widget a, Widget b) => Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(child: a),
        const SizedBox(width: AppSpacing.sm),
        Expanded(child: b),
      ],
    );

    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.only(bottom: AppSpacing.xl),
        children: [
          ResponsiveCenter(
            maxWidth: 760,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: AppSpacing.xs),
                const HomeHeader(),
                const SizedBox(height: AppSpacing.sm),
                _TitleRow(onBack: _close),
                const SizedBox(height: AppSpacing.md),
                _PhotoCard(
                  name: _name.text,
                  colorIndex: widget.user.avatarColorIndex,
                  photo: _photo,
                  onChange: _changePhoto,
                  onRemove: _photo == null ? null : () => _savePhoto(null),
                ),
                gap,
                _Card(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const _CardHeader(
                        icon: Icons.person_rounded,
                        circled: true,
                        title: 'Personal & Professional Information',
                        subtitle:
                            'Keep your information up to date for a better '
                            'learning experience.',
                      ),
                      const SizedBox(height: AppSpacing.md),
                      pair(
                        _Field(
                          label: 'Full Name',
                          required: true,
                          controller: _name,
                          validator: Validators.fullName,
                          onChanged: (_) => setState(() {}),
                          capitalization: TextCapitalization.words,
                        ),
                        _Field(
                          label: 'Email Address',
                          required: true,
                          icon: Icons.mail_outline_rounded,
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          validator: Validators.email,
                          readOnly: true,
                        ),
                      ),
                      rowGap,
                      pair(
                        _Field(
                          label: 'Phone Number',
                          icon: Icons.phone_outlined,
                          controller: _phone,
                          keyboardType: TextInputType.phone,
                          validator: (v) => (v ?? '').trim().isEmpty
                              ? null
                              : Validators.phone(v),
                        ),
                        _Field(
                          label: 'Employee ID',
                          icon: Icons.badge_outlined,
                          controller: _employeeId,
                          capitalization: TextCapitalization.characters,
                        ),
                      ),
                      rowGap,
                      pair(
                        _Field(
                          label: 'Organization',
                          icon: Icons.apartment_rounded,
                          controller: _organization,
                          capitalization: TextCapitalization.words,
                        ),
                        _Field(
                          label: 'Department',
                          icon: Icons.groups_outlined,
                          controller: _department,
                          capitalization: TextCapitalization.words,
                        ),
                      ),
                      rowGap,
                      pair(
                        _Field(
                          label: 'Job Title',
                          icon: Icons.work_outline_rounded,
                          controller: _jobTitle,
                          capitalization: TextCapitalization.words,
                        ),
                        _Field(
                          label: 'Location',
                          icon: Icons.location_on_outlined,
                          controller: _location,
                          capitalization: TextCapitalization.words,
                        ),
                      ),
                    ],
                  ),
                ),
                gap,
                _PreferencesCard(
                  language: _language,
                  prefs: _prefs,
                  onLanguage: (l) => setState(() => _language = l),
                  onPrefs: (p) => setState(() => _prefs = p),
                ),
                const SizedBox(height: AppSpacing.md),
                _Actions(saving: _saving, onCancel: _close, onSave: _save),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TitleRow extends StatelessWidget {
  const _TitleRow({required this.onBack});

  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IconButton(
          tooltip: 'Back',
          onPressed: onBack,
          padding: EdgeInsets.zero,
          constraints: const BoxConstraints.tightFor(width: 36, height: 40),
          icon: Icon(
            Icons.arrow_back_rounded,
            color: context.colors.primary,
            size: 28,
          ),
        ),
        const SizedBox(width: AppSpacing.xxs),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Edit Profile',
                style: context.text.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                'Update your personal and professional information.',
                style: context.text.bodyMedium?.copyWith(
                  color: context.palette.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _PhotoCard extends StatelessWidget {
  const _PhotoCard({
    required this.name,
    required this.colorIndex,
    required this.photo,
    required this.onChange,
    required this.onRemove,
  });

  final String name;
  final int colorIndex;
  final Uint8List? photo;
  final VoidCallback onChange;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
    );

    return _Card(
      child: LayoutBuilder(
        builder: (context, c) {
          final s = (c.maxWidth / 380).clamp(0.8, 1.0);
          final textStyle = context.text.labelLarge?.copyWith(
            fontSize: 13.5 * s,
            fontWeight: FontWeight.w500,
          );
          return Row(
            children: [
              Container(
                width: 96 * s,
                height: 96 * s,
                padding: EdgeInsets.all(4 * s),
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  shape: BoxShape.circle,
                ),
                child: UserAvatar(
                  name: name,
                  colorIndex: colorIndex,
                  photo: photo,
                  size: 88 * s,
                ),
              ),
              SizedBox(width: AppSpacing.sm * s),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Profile Photo',
                      style: context.text.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      'Update your profile photo to help others recognize '
                      'you on Proshikhon.',
                      style: context.text.bodySmall?.copyWith(
                        fontSize: 11.5,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Row(
                      children: [
                        Expanded(
                          flex: 6,
                          child: OutlinedButton.icon(
                            onPressed: onChange,
                            icon: Icon(Icons.upload_rounded, size: 18 * s),
                            label: const FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text('Change Photo', maxLines: 1),
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: Size(0, 40 * s),
                              padding: EdgeInsets.symmetric(horizontal: 8 * s),
                              foregroundColor: primary,
                              backgroundColor: palette.primarySoft.withValues(
                                alpha: 0.4,
                              ),
                              side: BorderSide(
                                color: primary.withValues(alpha: 0.5),
                              ),
                              textStyle: textStyle,
                              shape: shape,
                            ),
                          ),
                        ),
                        SizedBox(width: AppSpacing.xs * s),
                        Expanded(
                          flex: 5,
                          child: OutlinedButton.icon(
                            onPressed: onRemove,
                            icon: Icon(
                              Icons.delete_outline_rounded,
                              size: 18 * s,
                            ),
                            label: const FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text('Remove', maxLines: 1),
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: Size(0, 40 * s),
                              padding: EdgeInsets.symmetric(horizontal: 8 * s),
                              foregroundColor: palette.error,
                              backgroundColor: palette.errorSoft,
                              side: BorderSide(
                                color: palette.error.withValues(alpha: 0.45),
                              ),
                              textStyle: textStyle,
                              shape: shape,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Recommended: Square image, at least 512 x 512 pixels.',
                      style: context.text.bodySmall?.copyWith(
                        fontSize: 10.5,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _CardHeader extends StatelessWidget {
  const _CardHeader({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.circled = false,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool circled;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        circled
            ? Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: context.palette.primarySoft,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: primary, size: 22),
              )
            : SizedBox(width: 34, child: Icon(icon, color: primary, size: 28)),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: context.text.titleSmall?.copyWith(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Text(
                subtitle,
                style: context.text.bodySmall?.copyWith(
                  fontSize: 11.5,
                  color: context.palette.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Field extends StatelessWidget {
  const _Field({
    required this.label,
    required this.controller,
    this.icon,
    this.required = false,
    this.validator,
    this.onChanged,
    this.keyboardType,
    this.capitalization = TextCapitalization.none,
    this.readOnly = false,
  });

  final String label;
  final TextEditingController controller;
  final IconData? icon;
  final bool required;
  final FormFieldValidator<String>? validator;
  final ValueChanged<String>? onChanged;
  final TextInputType? keyboardType;
  final TextCapitalization capitalization;

  /// Shown but not editable (the email address is the account's sign-in).
  final bool readOnly;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
      borderSide: BorderSide(color: palette.border),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text.rich(
          TextSpan(
            text: label,
            children: [
              if (required)
                TextSpan(
                  text: ' *',
                  style: TextStyle(color: palette.error),
                ),
            ],
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: context.text.labelMedium?.copyWith(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: palette.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        TextFormField(
          controller: controller,
          readOnly: readOnly,
          validator: validator,
          onChanged: onChanged,
          keyboardType: keyboardType,
          textCapitalization: capitalization,
          textInputAction: TextInputAction.next,
          autovalidateMode: AutovalidateMode.onUserInteraction,
          style: context.text.bodyMedium?.copyWith(
            fontSize: 13.5,
            color: palette.textPrimary,
          ),
          decoration: InputDecoration(
            isDense: true,
            filled: true,
            fillColor: context.colors.surface,
            contentPadding: EdgeInsets.symmetric(
              horizontal: icon == null ? AppSpacing.sm : 0,
              vertical: 12,
            ),
            prefixIcon: icon == null
                ? null
                : Icon(icon, size: 19, color: palette.textPrimary),
            prefixIconConstraints: const BoxConstraints(
              minWidth: 38,
              minHeight: 20,
            ),
            errorMaxLines: 2,
            border: border,
            enabledBorder: border,
            focusedBorder: border.copyWith(
              borderSide: BorderSide(color: context.colors.primary, width: 1.4),
            ),
          ),
        ),
      ],
    );
  }
}

class _PreferencesCard extends StatelessWidget {
  const _PreferencesCard({
    required this.language,
    required this.prefs,
    required this.onLanguage,
    required this.onPrefs,
  });

  final AppLanguage language;
  final LearningPreferences prefs;
  final ValueChanged<AppLanguage> onLanguage;
  final ValueChanged<LearningPreferences> onPrefs;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
      borderSide: BorderSide(color: palette.border),
    );
    final switches = [
      (
        Icons.mail_outline_rounded,
        'Email Notifications',
        'Receive updates about new courses, announcements, and more.',
        prefs.emailNotifications,
        (bool v) => onPrefs(prefs.copyWith(emailNotifications: v)),
      ),
      (
        Icons.bar_chart_rounded,
        'Learning Progress Updates',
        'Get weekly progress reports via email.',
        prefs.progressUpdates,
        (bool v) => onPrefs(prefs.copyWith(progressUpdates: v)),
      ),
      (
        Icons.desktop_windows_outlined,
        'Product Updates',
        'Receive news about new features and platform updates.',
        prefs.productUpdates,
        (bool v) => onPrefs(prefs.copyWith(productUpdates: v)),
      ),
      (
        Icons.star_border_rounded,
        'Course Recommendations',
        'Get personalized course suggestions.',
        prefs.courseRecommendations,
        (bool v) => onPrefs(prefs.copyWith(courseRecommendations: v)),
      ),
    ];

    return _Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _CardHeader(
            icon: Icons.settings_rounded,
            title: 'Learning Preferences',
            subtitle:
                'Customize your learning experience and communication '
                'preferences.',
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              SizedBox(
                width: 34,
                child: Icon(
                  Icons.language_rounded,
                  size: 26,
                  color: palette.textPrimary,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Preferred Language',
                      style: context.text.labelMedium?.copyWith(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    DropdownButtonFormField<AppLanguage>(
                      initialValue: language,
                      isDense: true,
                      icon: Icon(
                        Icons.keyboard_arrow_down_rounded,
                        color: context.colors.primary,
                      ),
                      style: context.text.bodyMedium?.copyWith(
                        fontSize: 13.5,
                        color: palette.textPrimary,
                      ),
                      decoration: InputDecoration(
                        isDense: true,
                        filled: true,
                        fillColor: context.colors.surface,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.sm,
                          vertical: 10,
                        ),
                        border: border,
                        enabledBorder: border,
                        focusedBorder: border,
                      ),
                      items: [
                        for (final l in AppLanguage.values)
                          DropdownMenuItem(value: l, child: Text(l.label)),
                      ],
                      onChanged: (l) {
                        if (l != null) onLanguage(l);
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          for (final (icon, title, subtitle, value, onChanged) in switches)
            InkWell(
              onTap: () => onChanged(!value),
              borderRadius: BorderRadius.circular(AppRadius.sm),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    SizedBox(
                      width: 34,
                      child: Icon(icon, size: 24, color: palette.textPrimary),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: context.text.bodyMedium?.copyWith(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: palette.textPrimary,
                            ),
                          ),
                          Text(
                            subtitle,
                            style: context.text.bodySmall?.copyWith(
                              fontSize: 11,
                              color: palette.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Transform.scale(
                      scale: 0.85,
                      child: Switch(value: value, onChanged: onChanged),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _Actions extends StatelessWidget {
  const _Actions({
    required this.saving,
    required this.onCancel,
    required this.onSave,
  });

  final bool saving;
  final VoidCallback onCancel;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) {
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
    );
    final textStyle = context.text.labelLarge?.copyWith(
      fontSize: 15,
      fontWeight: FontWeight.w600,
    );
    return Row(
      children: [
        Expanded(
          child: OutlinedButton(
            onPressed: saving ? null : onCancel,
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 50),
              shape: shape,
              textStyle: textStyle,
              side: BorderSide(color: context.colors.primary),
            ),
            child: const Text('Cancel'),
          ),
        ),
        const SizedBox(width: AppSpacing.sm),
        Expanded(
          child: FilledButton.icon(
            onPressed: saving ? null : onSave,
            icon: saving
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : const Icon(Icons.save_outlined, size: 20),
            label: const FittedBox(
              fit: BoxFit.scaleDown,
              child: Text('Save Changes', maxLines: 1),
            ),
            style: FilledButton.styleFrom(
              minimumSize: const Size(0, 50),
              padding: const EdgeInsets.symmetric(horizontal: AppSpacing.sm),
              shape: shape,
              textStyle: textStyle,
            ),
          ),
        ),
      ],
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: context.palette.border),
      ),
      child: child,
    );
  }
}
