import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class VerificationRenewalScreen extends ConsumerStatefulWidget {
  const VerificationRenewalScreen({super.key});

  @override
  ConsumerState<VerificationRenewalScreen> createState() =>
      _VerificationRenewalScreenState();
}

class _VerificationRenewalScreenState
    extends ConsumerState<VerificationRenewalScreen> {
  final _email = TextEditingController();
  final _code = TextEditingController();
  bool _loading = true;
  bool _busy = false;
  bool _sent = false;
  String? _mockCode;
  Map<String, dynamic>? _status;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final status =
        await ref.read(appControllerProvider.notifier).loadVerificationStatus();
    if (!mounted) return;
    setState(() {
      _status = status;
      _loading = false;
      final suggested = status?['email'] as String? ??
          ref.read(appControllerProvider).workEmail;
      if (suggested != null && suggested.isNotEmpty && _email.text.isEmpty) {
        _email.text = suggested;
      }
    });
  }

  Future<void> _renew() async {
    final email = _email.text.trim();
    if (!email.contains('@') || !email.contains('.')) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid work email address.')),
      );
      return;
    }
    setState(() => _busy = true);
    if (!_sent) {
      final started = await ref
          .read(appControllerProvider.notifier)
          .startWorkplaceVerificationRenewal(email);
      if (!mounted) return;
      setState(() {
        _busy = false;
        _sent = started?['sent'] == true;
        _mockCode = started?['mockCode'] as String?;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            started?['message'] as String? ??
                (started?['sent'] == true
                    ? 'Verification code sent.'
                    : started?['error'] as String? ??
                        'Verification code could not be sent.'),
          ),
        ),
      );
      return;
    }

    final code = _code.text.trim();
    if (code.length != 6) {
      setState(() => _busy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter the six-digit verification code.')),
      );
      return;
    }
    final result = await ref
        .read(appControllerProvider.notifier)
        .renewWorkplaceVerification(email, code);
    if (!mounted) return;
    setState(() => _busy = false);
    if (result == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Verification could not be renewed.')),
      );
      return;
    }
    final verified = result['verified'] == true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          result['message'] as String? ??
              (verified
                  ? 'Workplace verification renewed.'
                  : 'That verification code does not match.'),
        ),
      ),
    );
    if (verified) {
      setState(() {
        _sent = false;
        _mockCode = null;
        _code.clear();
      });
    }
    await _refresh();
  }

  String _formatDate(Object? value) {
    if (value == null) return 'Not set';
    final parsed = DateTime.tryParse(value.toString())?.toLocal();
    if (parsed == null) return value.toString();
    final day = parsed.day.toString().padLeft(2, '0');
    final month = parsed.month.toString().padLeft(2, '0');
    return '$day/$month/${parsed.year}';
  }

  @override
  Widget build(BuildContext context) {
    final current = _status?['verificationCurrent'] == true;
    final verified = _status?['workplaceVerified'] == true;
    final domain = _status?['workplaceDomain'] as String? ?? 'your workplace';
    final days = _status?['verificationValidDays'];
    return Scaffold(
      appBar: AppBar(title: const Text('Verification renewal')),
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
                      'Renew by proving mailbox access for a ${_status?['workplaceName'] ?? 'workplace'} email domain. This does not confirm driving ability, insurance or personal character.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 20),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        current
                            ? Icons.verified_outlined
                            : Icons.warning_amber_outlined,
                        color: current
                            ? Theme.of(context).colorScheme.primary
                            : Theme.of(context).colorScheme.error,
                      ),
                      title: Text(
                        !verified
                            ? 'Not verified'
                            : current
                                ? 'Verification current'
                                : 'Verification expired',
                      ),
                      subtitle: Text(
                        'Expires ${_formatDate(_status?['verificationExpiresAt'])}'
                        '${days != null ? ' · renews every $days days' : ''}',
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _email,
                      enabled: !_sent,
                      keyboardType: TextInputType.emailAddress,
                      decoration: InputDecoration(
                        labelText: 'Work email (@$domain)',
                        prefixIcon: const Icon(Icons.alternate_email_rounded),
                      ),
                    ),
                    if (_sent) ...[
                      const SizedBox(height: 12),
                      TextField(
                        controller: _code,
                        keyboardType: TextInputType.number,
                        maxLength: 6,
                        decoration: InputDecoration(
                          labelText: 'Six-digit code',
                          prefixIcon: const Icon(Icons.pin_outlined),
                          helperText: _mockCode == null
                              ? 'Enter the code from your work inbox'
                              : 'Mock delivery code: $_mockCode',
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    FilledButton.icon(
                      onPressed: _busy ? null : _renew,
                      icon: Icon(
                        _sent ? Icons.verified_rounded : Icons.refresh_rounded,
                      ),
                      label: Text(
                        _sent
                            ? 'Confirm verification code'
                            : current
                                ? 'Send renewal code'
                                : 'Send restore code',
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
