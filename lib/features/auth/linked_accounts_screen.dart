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
    final identities = await ref
        .read(appControllerProvider.notifier)
        .listSocialIdentities();
    final status = await ref
        .read(appControllerProvider.notifier)
        .loadSocialOauthStatus();
    if (!mounted) return;
    setState(() {
      _identities = identities;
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
