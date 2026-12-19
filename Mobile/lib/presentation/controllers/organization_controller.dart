import 'package:equatable/equatable.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/organization.dart';
import '../../domain/usecases/organization_usecases.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';

final organizationsProvider = FutureProvider<List<Organization>>(
  (ref) => ref.watch(getOrganizationsProvider)(),
);

class OrganizationSelectionState extends Equatable {
  const OrganizationSelectionState({
    this.query = '',
    this.selectedId,
    this.submitting = false,
  });

  final String query;
  final String? selectedId;
  final bool submitting;

  OrganizationSelectionState copyWith({
    String? query,
    String? Function()? selectedId,
    bool? submitting,
  }) {
    return OrganizationSelectionState(
      query: query ?? this.query,
      selectedId: selectedId != null ? selectedId() : this.selectedId,
      submitting: submitting ?? this.submitting,
    );
  }

  @override
  List<Object?> get props => [query, selectedId, submitting];
}

class OrganizationSelectionController
    extends Notifier<OrganizationSelectionState> {
  @override
  OrganizationSelectionState build() => const OrganizationSelectionState();

  void setQuery(String value) => state = state.copyWith(query: value);

  void select(String id) => state = state.copyWith(selectedId: () => id);

  Future<Organization> selectByCode(String code) async {
    final org = await ref.read(findOrganizationByCodeProvider)(code);
    state = state.copyWith(selectedId: () => org.id, query: '');
    return org;
  }

  Future<void> submit() async {
    final id = state.selectedId;
    if (id == null) return;
    state = state.copyWith(submitting: true);
    try {
      await ref.read(authControllerProvider.notifier).joinOrganization(id);
    } finally {
      if (ref.mounted) state = state.copyWith(submitting: false);
    }
  }
}

final organizationSelectionProvider =
    NotifierProvider.autoDispose<
      OrganizationSelectionController,
      OrganizationSelectionState
    >(OrganizationSelectionController.new);

final visibleOrganizationsProvider =
    Provider.autoDispose<AsyncValue<List<Organization>>>((ref) {
      final selection = ref.watch(organizationSelectionProvider);
      return ref.watch(organizationsProvider).whenData((all) {
        if (selection.query.trim().isNotEmpty) {
          return GetOrganizations.filter(all, selection.query);
        }
        final recent = all.take(5).toList();
        final picked = all.where((o) => o.id == selection.selectedId);
        if (picked.isNotEmpty && !recent.contains(picked.first)) {
          recent.insert(0, picked.first);
        }
        return recent;
      });
    });
