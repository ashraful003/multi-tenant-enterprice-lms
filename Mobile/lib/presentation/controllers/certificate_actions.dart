import 'package:flutter/painting.dart' show Color;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:printing/printing.dart';

import '../../domain/entities/certificate.dart';
import '../../domain/usecases/certificate_usecases.dart';
import '../providers/learning_providers.dart';
import '../providers/usecase_providers.dart';
import '../services/certificate_pdf.dart';

class CertificateActions {
  CertificateActions(this._ref);

  final Ref _ref;

  Future<bool> download(Certificate c, {required Color accent}) async {
    final bytes = await CertificatePdf.build(c, accent: accent);
    final done = await Printing.layoutPdf(
      name: CertificatePdf.fileName(c),
      onLayout: (_) async => bytes,
    );
    if (done) await _record(c, CertificateAction.downloaded);
    return done;
  }

  Future<bool> share(Certificate c, {required Color accent}) async {
    final bytes = await CertificatePdf.build(c, accent: accent);
    final done = await Printing.sharePdf(
      bytes: bytes,
      filename: CertificatePdf.fileName(c),
      subject: '${c.courseTitle} — Proshikhon certificate',
      body:
          'I completed "${c.courseTitle}" on Proshikhon. '
          'Certificate ID: ${c.credentialId}',
    );
    if (done) await _record(c, CertificateAction.shared);
    return done;
  }

  Future<void> _record(Certificate c, CertificateAction action) async {
    await _ref.read(recordCertificateActionProvider)(c, action);
    _ref
      ..invalidate(certificatesProvider)
      ..invalidate(certificateByIdProvider(c.id));
  }
}

final certificateActionsProvider = Provider(CertificateActions.new);
