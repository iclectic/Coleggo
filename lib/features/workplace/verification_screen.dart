import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/workplace.dart';
import '../../data/repositories/backend_domain_repositories.dart';
import '../state/providers.dart';

class VerificationScreen extends ConsumerStatefulWidget {
  const VerificationScreen({super.key});

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _code = TextEditingController();
  bool _sent = false;
  bool _busy = false;
  bool _loadingWorkplace = false;
  bool _ssoAvailable = false;
  bool _ssoMock = true;
  bool _ssoExchangeReady = false;
  String? _ssoNote;
  String? _mockCode;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() async {
      await _ensureWorkplaceLoaded();
      await _loadSsoStatus();
    });
  }

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    super.dispose();
  }

  Future<void> _ensureWorkplaceLoaded() async {
    final state = ref.read(appControllerProvider);
    final workplaceId = state.selectedWorkplaceId;
    if (workplaceId == null || workplaceId.isEmpty) return;
    final repo = ref.read(workplaceRepositoryProvider);
    if (repo.findWorkplace(workplaceId) != null) return;
    if (repo is! BackendWorkplaceRepository) return;
    setState(() => _loadingWorkplace = true);
    await ref.read(appControllerProvider.notifier).loadWorkplaces();
    if (!mounted) return;
    setState(() => _loadingWorkplace = false);
  }

  Future<void> _loadSsoStatus() async {
    final status = await ref
        .read(appControllerProvider.notifier)
        .loadOidcStatus();
    if (!mounted) return;
    setState(() {
      _ssoAvailable = status?['enabled'] == true;
      _ssoMock = status?['mock'] != false;
      _ssoExchangeReady = status?['exchangeReady'] == true;
      _ssoNote = status?['note'] as String?;
    });
  }

  Future<void> _signInWithSso() async {
    setState(() => _busy = true);
    final ok = await ref
        .read(appControllerProvider.notifier)
        .signInWithWorkplaceSso();
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      context.go('/setup');
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              'Workplace SSO could not be completed.',
        ),
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (!_sent) {
      setState(() => _busy = true);
      final mockCode = await ref
          .read(appControllerProvider.notifier)
          .startWorkEmailVerification(_email.text.trim());
      if (!mounted) return;
      final error = ref.read(appControllerProvider).errorMessage;
      setState(() {
        _busy = false;
        _sent = error == null;
        _mockCode = mockCode;
      });
      if (error != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error)),
        );
      }
      return;
    }
    setState(() => _busy = true);
    final verified = await ref
        .read(appControllerProvider.notifier)
        .verifyWorkEmail(_email.text.trim(), _code.text.trim());
    if (!mounted) return;
    setState(() => _busy = false);
    if (verified) {
      context.go('/setup');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _mockCode == null
                ? 'That verification code does not match.'
                : 'That verification code does not match. Mock code: $_mockCode',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(appControllerProvider);
    final workplaceId = state.selectedWorkplaceId;
    final Workplace? workplace = workplaceId == null
        ? null
        : ref.watch(workplaceRepositoryProvider).findWorkplace(workplaceId);

    if (_loadingWorkplace) {
      return Scaffold(
        appBar: AppBar(title: const Text('Verify workplace')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (workplace == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Verify workplace')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Choose a workplace before starting verification. Coleggo will not invent a default workplace here.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                FilledButton(
                  onPressed: () => context.go('/workplace'),
                  child: const Text('Find workplace'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Verify workplace')),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppConstants.maxFormWidth,
            ),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Icon(
                    Icons.mark_email_read_outlined,
                    size: 62,
                    color: Theme.of(context).colorScheme.primary,
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Connect to ${workplace.name}',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Prove you can open a workplace email on the allowlist. This confirms organisation membership for safer colleague matching, not a person’s character or criminal history.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 28),
                  TextFormField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    enabled: !_sent,
                    decoration: const InputDecoration(
                      labelText: 'Work email address',
                      prefixIcon: Icon(Icons.alternate_email_rounded),
                    ),
                    validator: (value) {
                      final email = value?.trim() ?? '';
                      if (!email.contains('@') || !email.contains('.')) {
                        return 'Enter a valid work email address';
                      }
                      return null;
                    },
                  ),
                  if (_sent) ...[
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _code,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      autofocus: true,
                      decoration: InputDecoration(
                        labelText: 'Six-digit code',
                        prefixIcon: const Icon(Icons.pin_outlined),
                        helperText: _mockCode == null
                            ? 'Enter the code from your work inbox'
                            : 'Mock delivery code: $_mockCode',
                      ),
                      validator: (value) => value?.length == 6
                          ? null
                          : 'Enter the six-digit code',
                    ),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.primaryContainer,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Text(
                        _mockCode == null
                            ? 'A verification code was issued for mailbox proof. Live email delivery stays deferred until after human validation.'
                            : 'Mock mailbox mode issued code $_mockCode. No external email left this environment.',
                      ),
                    ),
                  ],
                  const SizedBox(height: 24),
                  FilledButton.icon(
                    onPressed: _busy ? null : _submit,
                    icon: Icon(
                      _sent ? Icons.verified_rounded : Icons.send_rounded,
                    ),
                    label: Text(
                      _sent ? 'Verify and continue' : 'Send verification code',
                    ),
                  ),
                  if (_ssoAvailable) ...[
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _busy || (!_ssoMock && !_ssoExchangeReady)
                          ? null
                          : _signInWithSso,
                      icon: const Icon(Icons.apartment_outlined),
                      label: Text(
                        _ssoMock
                            ? 'Continue with workplace SSO (mock)'
                            : 'Continue with workplace SSO',
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _ssoNote ??
                          (_ssoMock
                              ? 'Mock SSO signs you in with the staging workplace identity.'
                              : _ssoExchangeReady
                              ? 'Real OIDC token exchange is configured for this environment.'
                              : 'Workplace SSO is selected but IdP credentials are incomplete.'),
                      style: Theme.of(context).textTheme.bodySmall,
                      textAlign: TextAlign.center,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
