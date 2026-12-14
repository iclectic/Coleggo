import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class PrivacyDataScreen extends ConsumerStatefulWidget {
  const PrivacyDataScreen({super.key});

  @override
  ConsumerState<PrivacyDataScreen> createState() => _PrivacyDataScreenState();
}

class _PrivacyDataScreenState extends ConsumerState<PrivacyDataScreen> {
  bool _loading = true;
  bool _busy = false;
  Map<String, dynamic>? _privacy;
  Map<String, dynamic>? _lastExport;
  Map<String, dynamic>? _lastRetention;
  List<Map<String, dynamic>> _holds = const [];
  bool _canManageHolds = false;
  String _placeScope = 'user';
  final _subjectId = TextEditingController();
  final _reason = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  @override
  void dispose() {
    _subjectId.dispose();
    _reason.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final privacy = await notifier.loadPrivacyStatus();
    final holdsPack = await notifier.loadLegalHoldsPack();
    if (!mounted) return;
    setState(() {
      _privacy = privacy;
      _canManageHolds = holdsPack?['canManage'] == true;
      _holds = (holdsPack?['holds'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
      _loading = false;
    });
  }

  Future<void> _export() async {
    setState(() => _busy = true);
    final exported =
        await ref.read(appControllerProvider.notifier).exportAccountData();
    if (!mounted) return;
    setState(() {
      _busy = false;
      _lastExport = exported;
    });
    if (exported == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            ref.read(appControllerProvider).errorMessage ??
                'Your data export could not be prepared.',
          ),
        ),
      );
    }
  }

  Future<void> _copyExport() async {
    if (_lastExport == null) return;
    await Clipboard.setData(
      ClipboardData(text: const JsonEncoder.withIndent('  ').convert(_lastExport)),
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Export JSON copied to the clipboard.')),
    );
  }

  Future<void> _runRetention() async {
    setState(() => _busy = true);
    final result =
        await ref.read(appControllerProvider.notifier).applyRetentionJob();
    if (!mounted) return;
    setState(() {
      _busy = false;
      _lastRetention = result;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          result == null
              ? 'Retention job could not be run. Manual jobs may be disabled.'
              : result['skippedDueToGlobalHold'] == true
                  ? 'Retention skipped because of a global legal hold.'
                  : 'Retention applied.',
        ),
      ),
    );
  }

  Future<void> _placeHold() async {
    final reason = _reason.text.trim();
    if (reason.length < 3) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a short reason for the legal hold.')),
      );
      return;
    }
    if (_placeScope != 'global' && _subjectId.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('User and workplace holds need a subject id.'),
        ),
      );
      return;
    }
    setState(() => _busy = true);
    final hold = await ref.read(appControllerProvider.notifier).placeLegalHold(
          scope: _placeScope,
          subjectId:
              _placeScope == 'global' ? null : _subjectId.text.trim(),
          reason: reason,
        );
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          hold == null
              ? (ref.read(appControllerProvider).errorMessage ??
                  'The legal hold could not be placed.')
              : 'Legal hold placed (${hold['scope']}).',
        ),
      ),
    );
    if (hold != null) {
      _reason.clear();
      await _refresh();
    }
  }

  Future<void> _releaseHold(String holdId) async {
    setState(() => _busy = true);
    final ok =
        await ref.read(appControllerProvider.notifier).releaseLegalHold(holdId);
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'Legal hold released.'
              : (ref.read(appControllerProvider).errorMessage ??
                  'The legal hold could not be released.'),
        ),
      ),
    );
    if (ok) await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final hold = _privacy?['legalHoldActive'] == true;
    final retention = _privacy?['retention'] as Map<String, dynamic>?;
    final backend = ref.watch(backendModeEnabledProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Privacy and retention')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  maxWidth: AppConstants.maxFormWidth,
                ),
                child: ListView(
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text(
                      _privacy?['note'] as String? ??
                          'Export your account data or run staging retention jobs.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        hold
                            ? Icons.gavel_outlined
                            : Icons.verified_user_outlined,
                        color: hold
                            ? Theme.of(context).colorScheme.error
                            : Theme.of(context).colorScheme.primary,
                      ),
                      title: Text(
                        hold ? 'Legal hold active' : 'No active legal hold',
                      ),
                      subtitle: Text(
                        hold
                            ? 'Account deletion is paused while the hold applies.'
                            : 'Account deletion and retention can proceed normally.',
                      ),
                    ),
                    if (retention != null) ...[
                      const SizedBox(height: 8),
                      Text(
                        'Retention windows',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Moderation reports: ${retention['moderationReportsDays']} days · '
                        'Idempotency keys: ${retention['idempotencyKeysDays']} days · '
                        'Audit actor linkage: ${retention['auditActorLinkageDays']} days · '
                        'Removed messages: ${retention['removedMessagesDays']} days',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                    const SizedBox(height: 24),
                    FilledButton.icon(
                      onPressed: _busy ? null : _export,
                      icon: const Icon(Icons.download_outlined),
                      label: const Text('Export my data'),
                    ),
                    if (_lastExport != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        'Exported at ${_lastExport!['exportedAt'] ?? 'now'}. '
                        'Memberships: ${(_lastExport!['memberships'] as List<dynamic>? ?? const []).length}. '
                        'Audit events: ${(_lastExport!['auditEvents'] as List<dynamic>? ?? const []).length}.',
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: _copyExport,
                        icon: const Icon(Icons.copy_outlined),
                        label: const Text('Copy export JSON'),
                      ),
                    ],
                    const SizedBox(height: 24),
                    Text(
                      'Facilitator tools',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Manual retention is for staging and local pilots. Production should schedule this job instead.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _busy ? null : _runRetention,
                      icon: const Icon(Icons.auto_delete_outlined),
                      label: const Text('Apply retention now'),
                    ),
                    if (_lastRetention != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        'Reports purged: ${_lastRetention!['reportsPurged'] ?? 0}. '
                        'Idempotency purged: ${_lastRetention!['idempotencyPurged'] ?? 0}. '
                        'Events anonymised: ${_lastRetention!['eventsAnonymised'] ?? 0}. '
                        'Messages purged: ${_lastRetention!['messagesPurged'] ?? 0}.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                    if (backend) ...[
                      const SizedBox(height: 24),
                      Text(
                        'Legal holds',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _canManageHolds
                            ? 'Place or release holds that pause account deletion and retention. Keep reasons factual and short.'
                            : 'Only Circle organisers at your worksite can list or change legal holds. Your own hold status is shown above.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      if (_canManageHolds) ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          value: _placeScope,
                          decoration: const InputDecoration(
                            labelText: 'Scope',
                            border: OutlineInputBorder(),
                          ),
                          items: const [
                            DropdownMenuItem(
                              value: 'global',
                              child: Text('Global'),
                            ),
                            DropdownMenuItem(value: 'user', child: Text('User')),
                            DropdownMenuItem(
                              value: 'workplace',
                              child: Text('Workplace'),
                            ),
                          ],
                          onChanged: _busy
                              ? null
                              : (value) {
                                  if (value == null) return;
                                  setState(() => _placeScope = value);
                                },
                        ),
                        if (_placeScope != 'global') ...[
                          const SizedBox(height: 12),
                          TextField(
                            controller: _subjectId,
                            enabled: !_busy,
                            decoration: InputDecoration(
                              labelText: _placeScope == 'user'
                                  ? 'User id'
                                  : 'Workplace id',
                              border: const OutlineInputBorder(),
                            ),
                          ),
                        ],
                        const SizedBox(height: 12),
                        TextField(
                          controller: _reason,
                          enabled: !_busy,
                          maxLines: 2,
                          decoration: const InputDecoration(
                            labelText: 'Reason',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 12),
                        FilledButton.tonalIcon(
                          onPressed: _busy ? null : _placeHold,
                          icon: const Icon(Icons.gavel_outlined),
                          label: const Text('Place legal hold'),
                        ),
                        const SizedBox(height: 16),
                        if (_holds.isEmpty)
                          Text(
                            'No active legal holds.',
                            style: Theme.of(context).textTheme.bodySmall,
                          )
                        else
                          ..._holds.map((item) {
                            final id = item['id'] as String? ?? '';
                            final scope = item['scope'] as String? ?? 'unknown';
                            final subject =
                                item['subjectId'] as String? ?? 'none';
                            final reason = item['reason'] as String? ?? '';
                            return ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text('$scope · $subject'),
                              subtitle: Text(reason),
                              trailing: TextButton(
                                onPressed: _busy || id.isEmpty
                                    ? null
                                    : () => _releaseHold(id),
                                child: const Text('Release'),
                              ),
                            );
                          }),
                      ],
                    ],
                  ],
                ),
              ),
            ),
    );
  }
}
