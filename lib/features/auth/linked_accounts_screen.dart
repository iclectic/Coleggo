import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class LinkedAccountsScreen extends ConsumerStatefulWidget {
  const LinkedAccountsScreen({super.key});

  @override
  ConsumerState<LinkedAccountsScreen> createState() =>
      _LinkedAccountsScreenState();
}

class _LinkedAccountsScreenState extends ConsumerState<LinkedAccountsScreen> {
  bool _busy = false;
  bool _loading = true;
  bool _hasPassword = false;
  String? _email;
  List<Map<String, dynamic>> _identities = const [];
  List<Map<String, dynamic>> _providers = const [];
  String? _note;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    setState(() => _loading = true);
    final methods = await ref
        .read(appControllerProvider.notifier)
        .loadSignInMethods();
    final status = await ref
        .read(appControllerProvider.notifier)
        .loadSocialOauthStatus();
    if (!mounted) return;
    setState(() {
      _hasPassword = methods?['hasPassword'] == true;
      _email = methods?['email'] as String?;
      _identities = (methods?['identities'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
      _providers = (status?['providers'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
      _note = status?['mode'] == 'live'
          ? 'Linking uses the live provider authorize flow.'
          : 'Mock linking uses pilot authorization codes without a browser redirect.';
      _loading = false;
    });
  }

  bool _isLinked(String provider) =>
      _identities.any((item) => item['provider'] == provider);

  String _label(String provider) => switch (provider) {
    'google' => 'Google',
    'apple' => 'Apple',
    'microsoft' => 'Microsoft',
    _ => provider,
  };

  Future<void> _link(String provider) async {
    setState(() => _busy = true);
    final ok = await ref
        .read(appControllerProvider.notifier)
        .linkSocialProvider(provider);
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      await _refresh();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${_label(provider)} is now linked.')),
      );
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              '${_label(provider)} could not be linked.',
        ),
      ),
    );
  }

  Future<void> _unlink(String provider) async {
    final confirmed =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: Text('Unlink ${_label(provider)}?'),
            content: const Text(
              'You can still sign in with another linked provider or your email password. Coleggo keeps at least one sign-in method.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Keep linked'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Unlink'),
              ),
            ],
          ),
        ) ??
        false;
    if (!confirmed) return;
    setState(() => _busy = true);
    final ok = await ref
        .read(appControllerProvider.notifier)
        .unlinkSocialProvider(provider);
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      await _refresh();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${_label(provider)} has been unlinked.')),
      );
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              '${_label(provider)} could not be unlinked.',
        ),
      ),
    );
  }

  Future<void> _setPassword() async {
    final currentController = TextEditingController();
    final passwordController = TextEditingController();
    final confirmController = TextEditingController();
    final formKey = GlobalKey<FormState>();
    final saved =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: Text(_hasPassword ? 'Change password' : 'Set password'),
            content: Form(
              key: formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (_hasPassword)
                    TextFormField(
                      controller: currentController,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Current password',
                      ),
                      validator: (value) => (value == null || value.isEmpty)
                          ? 'Enter your current password'
                          : null,
                    ),
                  TextFormField(
                    controller: passwordController,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'New password',
                      helperText: 'At least 8 characters',
                    ),
                    validator: (value) {
                      if (value == null || value.length < 8) {
                        return 'Use at least 8 characters';
                      }
                      return null;
                    },
                  ),
                  TextFormField(
                    controller: confirmController,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'Confirm password',
                    ),
                    validator: (value) {
                      if (value != passwordController.text) {
                        return 'Passwords do not match';
                      }
                      return null;
                    },
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () {
                  if (formKey.currentState?.validate() != true) return;
                  Navigator.pop(context, true);
                },
                child: Text(_hasPassword ? 'Update password' : 'Set password'),
              ),
            ],
          ),
        ) ??
        false;
    final currentPassword = currentController.text;
    final password = passwordController.text;
    currentController.dispose();
    passwordController.dispose();
    confirmController.dispose();
    if (!saved) return;

    setState(() => _busy = true);
    final ok = await ref
        .read(appControllerProvider.notifier)
        .setAccountPassword(
          password: password,
          currentPassword: _hasPassword ? currentPassword : null,
        );
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      await _refresh();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _hasPassword
                ? 'Your password has been updated.'
                : 'Password saved. You can unlink social providers when you want.',
          ),
        ),
      );
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ref.read(appControllerProvider).errorMessage ??
              'Your password could not be saved.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Linked accounts')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.maxFormWidth,
          ),
          child: _loading
              ? const Padding(
                  padding: EdgeInsets.all(32),
                  child: CircularProgressIndicator(),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
                  children: [
                    Text(
                      'Connect Google, Apple or Microsoft to the account you already signed in with. Coleggo never silent-links on email alone.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    if (_note != null) ...[
                      const SizedBox(height: 8),
                      Text(
                        _note!,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                    const SizedBox(height: 20),
                    Card(
                      margin: const EdgeInsets.only(bottom: 16),
                      child: ListTile(
                        leading: Icon(
                          _hasPassword
                              ? Icons.password_rounded
                              : Icons.lock_open_rounded,
                        ),
                        title: Text(
                          _hasPassword
                              ? 'Email password set'
                              : 'No email password yet',
                        ),
                        subtitle: Text(
                          _email == null
                              ? (_hasPassword
                                    ? 'You can sign in with email and password.'
                                    : 'Set a password so you can unlink social providers safely.')
                              : (_hasPassword
                                    ? _email!
                                    : 'Set a password for $_email so you can unlink social providers safely.'),
                        ),
                        trailing: TextButton(
                          onPressed: _busy ? null : _setPassword,
                          child: Text(_hasPassword ? 'Change' : 'Set password'),
                        ),
                      ),
                    ),
                    for (final provider in _providers)
                      Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          leading: Icon(
                            _isLinked(provider['provider'] as String)
                                ? Icons.link_rounded
                                : Icons.link_off_rounded,
                          ),
                          title: Text(_label(provider['provider'] as String)),
                          subtitle: Text(
                            _isLinked(provider['provider'] as String)
                                ? 'Linked'
                                : provider['exchangeReady'] == true
                                ? 'Not linked yet'
                                : 'Provider not ready in this environment',
                          ),
                          trailing: _isLinked(provider['provider'] as String)
                              ? TextButton(
                                  onPressed: _busy
                                      ? null
                                      : () => _unlink(
                                          provider['provider'] as String,
                                        ),
                                  child: const Text('Unlink'),
                                )
                              : TextButton(
                                  onPressed:
                                      _busy || provider['exchangeReady'] != true
                                      ? null
                                      : () => _link(
                                          provider['provider'] as String,
                                        ),
                                  child: const Text('Link'),
                                ),
                        ),
                      ),
                    if (_identities.isEmpty)
                      Text(
                        'No linked providers yet.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                  ],
                ),
        ),
      ),
    );
  }
}
