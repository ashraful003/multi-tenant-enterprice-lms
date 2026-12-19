import 'dart:typed_data';
import 'dart:ui' show Color;

import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../../domain/entities/certificate.dart';

abstract final class CertificatePdf {
  static String verificationText(Certificate c) =>
      'Proshikhon Certificate of Completion\n'
      'ID: ${c.credentialId}\n'
      'Awarded to: ${c.recipientName}\n'
      'Course: ${c.courseTitle}\n'
      'Issued: ${DateFormat('d MMM yyyy').format(c.issuedAt)}';

  static String _pdfText(String s) => s
      .replaceAll('·', '-')
      .replaceAll(RegExp('[–—]'), '-')
      .replaceAll(RegExp('[‘’]'), "'")
      .replaceAll(RegExp('[“”]'), '"')
      .replaceAll(RegExp(r'[^\x20-\x7E]'), '');

  static String fileName(Certificate c) =>
      'Proshikhon-Certificate-${c.credentialId}.pdf';

  static Future<Uint8List> build(Certificate c, {required Color accent}) {
    final color = PdfColor.fromInt(accent.toARGB32());
    final soft = PdfColor.fromInt(accent.withValues(alpha: 0.12).toARGB32());
    const navy = PdfColor.fromInt(0xFF0B1B4D);
    const grey = PdfColor.fromInt(0xFF55617F);
    const gold = PdfColor.fromInt(0xFFF5B301);

    final doc = pw.Document(
      title: '${_pdfText(c.courseTitle)} - Certificate',
      author: 'Proshikhon',
    );

    doc.addPage(
      pw.Page(
        pageFormat: PdfPageFormat.a4.landscape,
        margin: const pw.EdgeInsets.all(24),
        build: (_) => pw.Container(
          decoration: pw.BoxDecoration(
            border: pw.Border.all(color: color, width: 3),
          ),
          padding: const pw.EdgeInsets.all(6),
          child: pw.Container(
            decoration: pw.BoxDecoration(
              border: pw.Border.all(color: soft, width: 1.5),
            ),
            padding: const pw.EdgeInsets.fromLTRB(40, 28, 40, 24),
            child: pw.Column(
              children: [
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Text(
                      'Proshikhon',
                      style: pw.TextStyle(
                        color: navy,
                        fontSize: 22,
                        fontWeight: pw.FontWeight.bold,
                      ),
                    ),
                    pw.Text(
                      'Learn - Grow - Perform',
                      style: const pw.TextStyle(color: grey, fontSize: 11),
                    ),
                  ],
                ),
                pw.SizedBox(height: 26),
                pw.Text(
                  'CERTIFICATE OF COMPLETION',
                  style: pw.TextStyle(
                    color: color,
                    fontSize: 26,
                    letterSpacing: 3,
                    fontWeight: pw.FontWeight.bold,
                  ),
                ),
                pw.SizedBox(height: 16),
                pw.Text(
                  'This is to certify that',
                  style: const pw.TextStyle(color: grey, fontSize: 13),
                ),
                pw.SizedBox(height: 8),
                pw.Text(
                  _pdfText(c.recipientName),
                  style: pw.TextStyle(
                    color: navy,
                    fontSize: 32,
                    fontWeight: pw.FontWeight.bold,
                  ),
                ),
                pw.Container(
                  width: 280,
                  height: 1.2,
                  margin: const pw.EdgeInsets.symmetric(vertical: 8),
                  color: gold,
                ),
                pw.Text(
                  'has successfully completed the course',
                  style: const pw.TextStyle(color: grey, fontSize: 13),
                ),
                pw.SizedBox(height: 8),
                pw.Text(
                  _pdfText(c.courseTitle),
                  textAlign: pw.TextAlign.center,
                  style: pw.TextStyle(
                    color: navy,
                    fontSize: 22,
                    fontWeight: pw.FontWeight.bold,
                  ),
                ),
                if (c.courseSubtitle.isNotEmpty)
                  pw.Padding(
                    padding: const pw.EdgeInsets.only(top: 4),
                    child: pw.Text(
                      _pdfText(c.courseSubtitle),
                      style: const pw.TextStyle(color: grey, fontSize: 12),
                    ),
                  ),
                pw.Spacer(),
                pw.Row(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    _field(
                      'Date of Issue',
                      DateFormat('d MMMM yyyy').format(c.issuedAt),
                    ),
                    pw.SizedBox(width: 40),
                    _field('Instructor', _pdfText(c.instructor)),
                    pw.Spacer(),
                    pw.Column(
                      children: [
                        pw.BarcodeWidget(
                          barcode: pw.Barcode.qrCode(),
                          data: verificationText(c),
                          drawText: false,
                          width: 78,
                          height: 78,
                          color: navy,
                        ),
                        pw.SizedBox(height: 4),
                        pw.Text(
                          'Scan to Verify',
                          style: const pw.TextStyle(color: grey, fontSize: 9),
                        ),
                      ],
                    ),
                  ],
                ),
                pw.SizedBox(height: 10),
                pw.Text(
                  'Certificate ID: ${_pdfText(c.credentialId)}',
                  style: const pw.TextStyle(color: grey, fontSize: 10),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    return doc.save();
  }

  static pw.Widget _field(String label, String value) {
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Text(
          value,
          style: pw.TextStyle(
            color: const PdfColor.fromInt(0xFF0B1B4D),
            fontSize: 12,
            fontWeight: pw.FontWeight.bold,
          ),
        ),
        pw.Container(
          width: 150,
          height: 0.8,
          margin: const pw.EdgeInsets.symmetric(vertical: 3),
          color: const PdfColor.fromInt(0xFFB8C2D6),
        ),
        pw.Text(
          label,
          style: const pw.TextStyle(
            color: PdfColor.fromInt(0xFF55617F),
            fontSize: 10,
          ),
        ),
      ],
    );
  }
}
