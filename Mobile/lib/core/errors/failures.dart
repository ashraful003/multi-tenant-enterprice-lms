import 'package:equatable/equatable.dart';

sealed class Failure extends Equatable implements Exception {
  const Failure(this.message);

  final String message;

  @override
  List<Object?> get props => [message];

  @override
  String toString() => message;
}

class StorageFailure extends Failure {
  const StorageFailure([
    super.message = 'Something went wrong while accessing local storage.',
  ]);
}

class NotFoundFailure extends Failure {
  const NotFoundFailure([super.message = 'The requested item was not found.']);
}

class ValidationFailure extends Failure {
  const ValidationFailure(super.message);
}

class AuthFailure extends Failure {
  const AuthFailure(super.message);
}

/// The server could not be reached (no connection, or it did not answer).
class NetworkFailure extends Failure {
  const NetworkFailure([
    super.message = 'Could not reach the server. Check your internet connection and try again.',
  ]);
}

class EmptyDataFailure extends Failure {
  const EmptyDataFailure([super.message = 'No data is available yet.']);
}

class UnexpectedFailure extends Failure {
  const UnexpectedFailure([
    super.message = 'An unexpected error occurred. Please try again.',
  ]);
}
