import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'data/datasources/local/hive_database.dart';
import 'presentation/providers/repository_providers.dart';
import 'presentation/providers/usecase_providers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await HiveDatabase.instance.init();
  final prefs = await SharedPreferences.getInstance();

  final container = ProviderContainer(
    retry: (_, _) => null,
    overrides: [sharedPreferencesProvider.overrideWithValue(prefs)],
  );
  try {
    await container.read(initializeLocalDataProvider)();
  } catch (e) {
    debugPrint('Failed to initialise local data: $e');
  }

  runApp(
    UncontrolledProviderScope(
      container: container,
      child: const ProshikhonApp(),
    ),
  );
}
