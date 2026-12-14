import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../state/app_controller.dart';
import '../state/providers.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _firstName = TextEditingController();
  bool _busy = false;
  bool _registerMode = false;
  bool _socialEnabled = false;
  bool _socialMock = true;
  List<Map<String, dynamic>> _providers = const [];
  String? _linkHint;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_loadSocialStatus);
  }

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    _firstName.dispose();
    super.dispose();
  }

  Future<void> _loadSocialStatus() async {
    final status = await ref
        .read(appControllerProvider.notifier)
        .loadSocialOauthStatus();
    if (!mounted || status == null) return;
    setState(() {
      _socialEnabled = status['enabled'] == true;
      _socialMock = status['mode'] != 'live';
      _providers = (status['providers'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
    });
  }

  Future<void> _continueLocal() async {
    setState(() => _busy = true);
    await ref.read(appControllerProvider.notifier).continueWithoutAccount();
    if (!mounted) return;
    setState(() => _busy = false);
    context.go('/verify');
  }

  Future<void> _submitEmail() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _linkHint = null;
    });
    final ok = _registerMode
        ? await ref
              .read(appControllerProvider.notifier)
              .registerEmailAccount(
                email: _email.text.trim(),
                password: _password.text,
                firstName: _firstName.text.trim(),
              )
        : await ref
              .read(appControllerProvider.notifier)
              .signInWithEmail(_email.text.trim(), _password.text);
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      context.go('/verify');
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              (_registerMode
                  ? 'Your account could not be created.'
                  : 'Email sign-in could not be completed.'),
        ),
      ),
    );
  }

  Future<void> _signInWithProvider(String provider) async {
    setState(() {
      _busy = true;
      _linkHint = null;
    });
    final result = await ref
        .read(appControllerProvider.notifier)
        .signInWithSocialProvider(provider);
    if (!mounted) return;
    setState(() => _busy = false);
    if (result == SocialSignInResult.needsLink) {
      setState(() {
        _linkHint =
            'An account already uses that email. Sign in with email and password, then link $provider in Linked accounts.';
      });
      return;
    }
    if (result == SocialSignInResult.success) {
      final verified = ref.read(appControllerProvider).workplaceVerified;
      context.go(verified ? '/setup' : '/verify');
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              'Social sign-in could not be completed.',
        ),
      ),
    );
  }

  String _providerLabel(String provider) {
    return switch (provider) {
      'google' => 'Google',
      'apple' => 'Apple',
      'microsoft' => 'Microsoft',
      _ => provider,
    };
  }

  IconData _providerIcon(String provider) {
    return switch (provider) {
      'google' => Icons.g_mobiledata_rounded,
      'apple' => Icons.apple,
      'microsoft' => Icons.window_outlined,
      _ => Icons.login_rounded,
    };
  }

  @override
  Widget build(BuildContext context) {
    final backendMode = ref.watch(backendModeEnabledProvider);
    final inviteCode = ref.watch(appControllerProvider).pendingInvitationCode;
    return Scaffold(
      appBar: AppBar(title: const Text('Sign in')),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppConstants.maxFormWidth,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Icon(
                  Icons.lock_person_outlined,
                  size: 62,
                  color: Theme.of(context).colorScheme.primary,
                ),
                const SizedBox(height: 20),
                Text(
                  'Create or open your Coleggo account',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                const Text(
                  'Google, Apple and Microsoft sign-in create your account. Workplace verification stays a separate step so only verified colleagues share Circles.',
                  textAlign: TextAlign.center,
                ),
                if (inviteCode != null && inviteCode.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text(
                    'Workplace invitation $inviteCode will be attached when you create an email account.',
                    style: Theme.of(context).textTheme.bodySmall,
                    textAlign: TextAlign.center,
                  ),
                ],
                const SizedBox(height: 28),
                if (!backendMode) ...[
                  FilledButton.icon(
                    onPressed: _busy ? null : _continueLocal,
                    icon: const Icon(Icons.arrow_forward_rounded),
                    label: const Text('Continue to workplace verification'),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Local prototype mode does not call consumer OAuth providers.',
                    style: Theme.of(context).textTheme.bodySmall,
                    textAlign: TextAlign.center,
                  ),
                ] else ...[
                  if (_socialEnabled) ...[
                    for (final provider in _providers)
                      if (provider['exchangeReady'] == true) ...[
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: OutlinedButton.icon(
                            onPressed: _busy
                                ? null
                                : () => _signInWithProvider(
                                    provider['provider'] as String,
                                  ),
                            icon: Icon(
                              _providerIcon(provider['provider'] as String),
                            ),
                            label: Text(
                              _socialMock
                                  ? 'Continue with ${_providerLabel(provider['provider'] as String)} (mock)'
                                  : 'Continue with ${_providerLabel(provider['provider'] as String)}',
                            ),
                          ),
                        ),
                      ],
                    Text(
                      _socialMock
                          ? 'Mock consumer OAuth for pilot builds. Real provider credentials stay deferred.'
                          : 'Live consumer OAuth is configured for this environment.',
                      style: Theme.of(context).textTheme.bodySmall,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 20),
                    const Divider(),
                    const SizedBox(height: 12),
                  ],
                  Text(
                    _registerMode
                        ? 'Create an email account'
                        : 'Or sign in with email',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        if (_registerMode) ...[
                          TextFormField(
                            controller: _firstName,
                            textCapitalization: TextCapitalization.words,
                            decoration: const InputDecoration(
                              labelText: 'First name',
                              prefixIcon: Icon(Icons.badge_outlined),
                            ),
                            validator: (value) =>
                                (value == null || value.trim().isEmpty)
                                ? 'Enter your first name'
                                : null,
                          ),
                          const SizedBox(height: 12),
                        ],
                        TextFormField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(
                            labelText: 'Email',
                            prefixIcon: Icon(Icons.alternate_email_rounded),
                          ),
                          validator: (value) {
                            final email = value?.trim() ?? '';
                            if (!email.contains('@') || !email.contains('.')) {
                              return 'Enter a valid email address';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _password,
                          obscureText: true,
                          decoration: InputDecoration(
                            labelText: 'Password',
                            prefixIcon: const Icon(Icons.password_outlined),
                            helperText: _registerMode
                                ? 'At least 8 characters'
                                : null,
                          ),
                          validator: (value) {
                            if (value == null || value.isEmpty) {
                              return 'Enter your password';
                            }
                            if (_registerMode && value.length < 8) {
                              return 'Use at least 8 characters';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 16),
                        FilledButton.icon(
                          onPressed: _busy ? null : _submitEmail,
                          icon: Icon(
                            _registerMode
                                ? Icons.person_add_alt_1_rounded
                                : Icons.login_rounded,
                          ),
                          label: Text(
                            _registerMode
                                ? 'Create account'
                                : 'Sign in with email',
                          ),
                        ),
                        TextButton(
                          onPressed: _busy
                              ? null
                              : () => setState(() {
                                  _registerMode = !_registerMode;
                                  _linkHint = null;
                                }),
                          child: Text(
                            _registerMode
                                ? 'Already have an account? Sign in'
                                : 'Need an account? Register with email',
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (_linkHint != null) ...[
                    const SizedBox(height: 16),
                    Text(
                      _linkHint!,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.error,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
