import 'package:flutter/foundation.dart';

import 'exceptions.dart';
import 'failures.dart';

Future<T> guardStorage<T>(Future<T> Function() action) async {
  try {
    return await action();
  } on Failure {
    rethrow;
  } on RecordNotFoundException catch (e) {
    throw NotFoundFailure(e.message);
  } on LocalStorageException catch (e) {
    debugPrint(e.toString());
    throw StorageFailure(e.message);
  } catch (e, st) {
    debugPrint('Unexpected storage error: $e\n$st');
    throw const StorageFailure();
  }
}

/// Runs a call to the server and turns what goes wrong into a [Failure] the screens already understand.
/// [wrongLogin] is the text for a 401 on a sign-in (which means wrong password, not an expired session).
Future<T> guardApi<T>(Future<T> Function() action, {String? wrongLogin}) async {
  try {
    return await action();
  } on Failure {
    rethrow;
  } on ApiException catch (e) {
    if (e.isOffline) throw NetworkFailure(e.message);
    if (e.status == 401) {
      throw AuthFailure(
        wrongLogin ?? 'Your session has ended. Please sign in again.',
      );
    }
    if (e.status == 404) throw NotFoundFailure(e.message);
    if (e.status == 409 || e.status == 400 || e.status == 422) {
      throw ValidationFailure(e.message);
    }
    if (e.status == 403) throw AuthFailure(e.message);
    if (e.status == 429) {
      throw const ValidationFailure(
        'Too many attempts. Please wait a moment and try again.',
      );
    }
    throw UnexpectedFailure(e.message);
  } on RecordNotFoundException catch (e) {
    throw NotFoundFailure(e.message);
  } on LocalStorageException catch (e) {
    debugPrint(e.toString());
    throw StorageFailure(e.message);
  } catch (e, st) {
    debugPrint('Unexpected error: $e\n$st');
    throw const UnexpectedFailure();
  }
}

String messageFromError(Object error) {
  if (error is Failure) return error.message;
  debugPrint('Unexpected error: $error');
  return const UnexpectedFailure().message;
}
