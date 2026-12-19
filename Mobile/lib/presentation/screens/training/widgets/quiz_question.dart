import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../data/datasources/remote/quiz_models.dart';
import '../../../../data/datasources/remote/training_models.dart';

int wordCount(String text) =>
    text.trim().isEmpty ? 0 : text.trim().split(RegExp(r'\s+')).length;

/// The input for one question, of any of the seven types. Read-only without [onChanged].
class QuizQuestionField extends StatelessWidget {
  const QuizQuestionField({
    super.key,
    required this.question,
    required this.number,
    required this.answer,
    this.onChanged,
    this.attachment,
    this.onAttach,
  });

  final QuizQuestion question;
  final int number;
  final Json answer;
  final ValueChanged<Json>? onChanged;
  final QuizAttachment? attachment;
  final VoidCallback? onAttach;

  bool get _editable => onChanged != null;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '$number. ${question.type == 'fill_in_blank' ? _numberedGaps(question.prompt) : question.prompt}',
              style: theme.textTheme.titleSmall,
            ),
            Text(
              '${_points(question.points)} pt',
              style: theme.textTheme.bodySmall,
            ),
            const SizedBox(height: AppSpacing.xs),
            ..._inputs(context),
          ],
        ),
      ),
    );
  }

  static String _points(double p) =>
      p == p.roundToDouble() ? '${p.round()}' : '$p';

  /// "Raise the {{1}}" reads "Raise the ___(1)"; the fields below carry the same numbers.
  static String _numberedGaps(String prompt) =>
      prompt.replaceAllMapped(RegExp(r'\{\{(\d+)\}\}'), (m) => '___(${m[1]})');

  List<Widget> _inputs(BuildContext context) => switch (question.type) {
    'mcq_single' => [
      RadioGroup<String>(
        groupValue: answer['optionId'] as String?,
        onChanged: (id) => onChanged?.call({'optionId': id}),
        child: Column(
          children: [
            for (final option in question.options)
              RadioListTile<String>(
                value: option.id,
                enabled: _editable,
                title: Text(option.text),
              ),
          ],
        ),
      ),
    ],
    'mcq_multi' => [
      for (final option in question.options)
        CheckboxListTile(
          controlAffinity: ListTileControlAffinity.leading,
          title: Text(option.text),
          value: _picked.contains(option.id),
          onChanged: _editable
              ? (on) => onChanged!({
                  'optionIds': [
                    for (final id in _picked)
                      if (id != option.id) id,
                    if (on == true) option.id,
                  ],
                })
              : null,
        ),
    ],
    'true_false' => [
      RadioGroup<bool>(
        groupValue: answer['value'] as bool?,
        onChanged: (v) => onChanged?.call({'value': v}),
        child: Column(
          children: [
            for (final value in const [true, false])
              RadioListTile<bool>(
                value: value,
                enabled: _editable,
                title: Text(value ? 'True' : 'False'),
              ),
          ],
        ),
      ),
    ],
    'short_answer' => [
      TextFormField(
        initialValue: answer['text'] as String? ?? '',
        enabled: _editable,
        maxLength: 500,
        decoration: const InputDecoration(labelText: 'Your answer'),
        onChanged: (text) => onChanged?.call({'text': text}),
      ),
    ],
    'fill_in_blank' => [for (final blank in question.blanks) _blank(blank)],
    'matching_ordering' =>
      question.items.isNotEmpty ? _ordering() : _matching(),
    'written_descriptive' => _written(context),
    _ => const [Text('Answer this question on the website.')],
  };

  List<String> get _picked =>
      (answer['optionIds'] as List?)?.cast<String>() ?? const [];

  Widget _blank(({int index, List<String>? choices}) blank) {
    final given = [
      for (final b in (answer['blanks'] as List? ?? const [])) b as Json,
    ];
    final current =
        given.where((b) => b['index'] == blank.index).firstOrNull?['value']
            as String?;
    void put(String value) => onChanged?.call({
      'blanks': [
        for (final b in given)
          if (b['index'] != blank.index) b,
        {'index': blank.index, 'value': value},
      ],
    });
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: blank.choices == null
          ? TextFormField(
              initialValue: current ?? '',
              enabled: _editable,
              decoration: InputDecoration(labelText: 'Blank ${blank.index}'),
              onChanged: put,
            )
          : DropdownButtonFormField<String>(
              initialValue: current,
              decoration: InputDecoration(labelText: 'Blank ${blank.index}'),
              items: [
                for (final c in blank.choices!)
                  DropdownMenuItem(value: c, child: Text(c)),
              ],
              onChanged: _editable ? (v) => put(v ?? '') : null,
            ),
    );
  }

  List<Widget> _ordering() {
    final byId = {for (final item in question.items) item.id: item.text};
    final order =
        (answer['orderedIds'] as List?)?.cast<String>() ??
        [for (final item in question.items) item.id];
    void move(int from, int by) {
      final next = [...order];
      next.insert(from + by, next.removeAt(from));
      onChanged!({'orderedIds': next});
    }

    return [
      for (final (i, id) in order.indexed)
        ListTile(
          key: ValueKey(id),
          contentPadding: EdgeInsets.zero,
          leading: Text('${i + 1}.'),
          title: Text(byId[id] ?? ''),
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              IconButton(
                tooltip: 'Move ${byId[id]} up',
                icon: const Icon(Icons.arrow_upward_rounded),
                onPressed: _editable && i > 0 ? () => move(i, -1) : null,
              ),
              IconButton(
                tooltip: 'Move ${byId[id]} down',
                icon: const Icon(Icons.arrow_downward_rounded),
                onPressed: _editable && i < order.length - 1
                    ? () => move(i, 1)
                    : null,
              ),
            ],
          ),
        ),
    ];
  }

  List<Widget> _matching() {
    final pairs = [
      for (final p in (answer['pairs'] as List? ?? const [])) p as Json,
    ];
    return [
      for (final left in question.left)
        Padding(
          padding: const EdgeInsets.only(bottom: AppSpacing.sm),
          child: DropdownButtonFormField<String>(
            initialValue:
                pairs
                        .where((p) => p['leftId'] == left.id)
                        .firstOrNull?['rightId']
                    as String?,
            isExpanded: true,
            decoration: InputDecoration(labelText: left.text),
            items: [
              for (final r in question.right)
                DropdownMenuItem(value: r.id, child: Text(r.text)),
            ],
            onChanged: _editable
                ? (rightId) => onChanged!({
                    'pairs': [
                      for (final p in pairs)
                        if (p['leftId'] != left.id) p,
                      {'leftId': left.id, 'rightId': rightId},
                    ],
                  })
                : null,
          ),
        ),
    ];
  }

  List<Widget> _written(BuildContext context) {
    final text = answer['text'] as String? ?? '';
    final words = wordCount(text);
    return [
      for (final c in question.rubric)
        Text(
          '• ${c.criterion} (${_points(c.maxPoints)} pt)${c.description == null ? '' : ': ${c.description}'}',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      const SizedBox(height: AppSpacing.xs),
      TextFormField(
        initialValue: text,
        enabled: _editable,
        minLines: 5,
        maxLines: 12,
        maxLength: 20000,
        decoration: const InputDecoration(
          labelText: 'Your answer',
          counterText: '',
        ),
        onChanged: (v) => onChanged?.call({'text': v}),
      ),
      Text(
        '$words words${question.minWords > 0 ? ' (at least ${question.minWords})' : ''}',
        style: Theme.of(context).textTheme.bodySmall,
      ),
      if (attachment != null)
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const Icon(Icons.attach_file_rounded),
          title: Text(attachment!.name),
        ),
      if (question.allowAttachment && onAttach != null)
        OutlinedButton.icon(
          onPressed: onAttach,
          icon: const Icon(Icons.add_photo_alternate_outlined),
          label: Text(attachment == null ? 'Attach a photo' : 'Replace photo'),
        ),
    ];
  }
}
