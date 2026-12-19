class LocalStorageException implements Exception {
  const LocalStorageException(this.message, [this.cause]);

  final String message;
  final Object? cause;

  @override
  String toString() => 'LocalStorageException: $message ($cause)';
}

class RecordNotFoundException implements Exception {
  const RecordNotFoundException(this.message);

  final String message;

  @override
  String toString() => 'RecordNotFoundException: $message';
}

/// An answer the server refused, or no answer at all ([status] 0).
class ApiException implements Exception {
  const ApiException(this.status, this.message, {this.code = ''});

  final int status;
  final String message;

  /// The server's own code, such as TENANT_REQUIRED or INVALID_JOIN_CODE.
  final String code;

  bool get isOffline => status == 0;
  bool get isUnauthorized => status == 401;

  /// A rejection that will not change by trying again later.
  bool get isFinal =>
      status >= 400 &&
      status < 500 &&
      status != 401 &&
      status != 408 &&
      status != 429;

  @override
  String toString() =>
      'ApiException($status${code.isEmpty ? '' : ' $code'}): $message';
}
