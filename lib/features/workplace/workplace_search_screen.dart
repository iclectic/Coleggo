import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/workplace.dart';
import '../../data/repositories/backend_domain_repositories.dart';
import '../state/providers.dart';

class WorkplaceSearchScreen extends ConsumerStatefulWidget {
  const WorkplaceSearchScreen({super.key});

  @override
  ConsumerState<WorkplaceSearchScreen> createState() =>
      _WorkplaceSearchScreenState();
}

class _WorkplaceSearchScreenState extends ConsumerState<WorkplaceSearchScreen> {
  String _query = '';
  final _inviteCode = TextEditingController();
  bool _resolvingInvite = false;
  bool _loadingDirectory = false;
  bool _directoryFailed = false;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_ensureDirectoryLoaded);
  }

  @override
  void dispose() {
    _inviteCode.dispose();
    super.dispose();
  }

  Future<void> _ensureDirectoryLoaded() async {
    if (!ref.read(backendModeEnabledProvider)) return;
    final repo = ref.read(workplaceRepositoryProvider);
    if (repo is BackendWorkplaceRepository && repo.getWorkplaces().isNotEmpty) {
      return;
    }
    setState(() {
      _loadingDirectory = true;
      _directoryFailed = false;
    });
    final ok = await ref.read(appControllerProvider.notifier).loadWorkplaces();
    if (!mounted) return;
    setState(() {
      _loadingDirectory = false;
      _directoryFailed = !ok;
    });
  }

  Future<void> _redeemInvite() async {
    final code = _inviteCode.text.trim();
    if (code.length < 4) return;
    setState(() => _resolvingInvite = true);
    final workplace = await ref
        .read(appControllerProvider.notifier)
        .resolveInvitationCode(code);
    if (!mounted) return;
    setState(() => _resolvingInvite = false);
    if (workplace == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invitation code not found.')),
      );
      return;
    }
    final worksites = (workplace['worksites'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    if (worksites.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('That workplace has no worksites yet.')),
      );
      return;
    }
    String worksiteId = worksites.first['id'] as String;
    if (worksites.length > 1 && mounted) {
      final selected = await showModalBottomSheet<String>(
        context: context,
        builder: (context) => SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const ListTile(title: Text('Choose a worksite')),
              for (final site in worksites)
                ListTile(
                  title: Text(site['name'] as String? ?? 'Worksite'),
                  onTap: () => Navigator.pop(context, site['id'] as String),
                ),
            ],
          ),
        ),
      );
      if (selected == null) return;
      worksiteId = selected;
    }
    await ref
        .read(appControllerProvider.notifier)
        .selectWorkplaceFromInvite(
          workplaceId: workplace['id'] as String,
          worksiteId: worksiteId,
          invitationCode: code,
        );
    if (!mounted) return;
    context.go('/auth');
  }

  @override
  Widget build(BuildContext context) {
    final workplaces = ref
        .watch(workplaceRepositoryProvider)
        .getWorkplaces()
        .where((item) => item.name.toLowerCase().contains(_query.toLowerCase()))
        .toList();
    final backendMode = ref.watch(backendModeEnabledProvider);
    return Scaffold(
      appBar: AppBar(title: const Text(AppConstants.appName)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppConstants.maxFormWidth,
            ),
            child: ListView(
              padding: const EdgeInsets.all(24),
              children: [
                Text(
                  'Where do you work?',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  backendMode
                      ? 'Choose your organisation from the live workplace directory, or redeem an employer invitation.'
                      : 'Choose a fictional organisation to explore the Coleggo prototype.',
                ),
                const SizedBox(height: 20),
                if (backendMode) ...[
                  TextField(
                    controller: _inviteCode,
                    textCapitalization: TextCapitalization.characters,
                    decoration: const InputDecoration(
                      prefixIcon: Icon(Icons.vpn_key_outlined),
                      labelText: 'Employer invitation code',
                      helperText:
                          'Optional. Resolves a workplace without searching.',
                    ),
                  ),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: _resolvingInvite ? null : _redeemInvite,
                    child: Text(
                      _resolvingInvite ? 'Resolving…' : 'Use invitation code',
                    ),
                  ),
                  const SizedBox(height: 20),
                ],
                TextField(
                  onChanged: (value) => setState(() => _query = value),
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.search_rounded),
                    labelText: 'Search workplaces',
                  ),
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Theme.of(context).colorScheme.tertiaryContainer,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.science_outlined),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          backendMode
                              ? 'Workplaces come from the API. Exact home addresses are never shown here.'
                              : 'All organisations, worksites and people shown here are fictional prototype data.',
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                if (_loadingDirectory)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Center(child: CircularProgressIndicator()),
                  )
                else if (_directoryFailed)
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'The workplace directory could not be loaded.',
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton(
                        onPressed: _ensureDirectoryLoaded,
                        child: const Text('Retry'),
                      ),
                    ],
                  )
                else if (workplaces.isEmpty)
                  Text(
                    backendMode
                        ? 'No workplaces match that search yet.'
                        : 'No workplaces match that search.',
                  )
                else
                  for (final workplace in workplaces)
                    _WorkplaceCard(workplace: workplace),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _WorkplaceCard extends ConsumerWidget {
  const _WorkplaceCard({required this.workplace});
  final Workplace workplace;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ExpansionTile(
        leading: CircleAvatar(child: Text(workplace.name.substring(0, 1))),
        title: Text(
          workplace.name,
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Text(
          '${workplace.industry} · ${workplace.worksites.length} ${workplace.worksites.length == 1 ? 'worksite' : 'worksites'}',
        ),
        children: workplace.worksites
            .map(
              (site) => ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 24),
                leading: const Icon(Icons.location_city_rounded),
                title: Text(site.name),
                subtitle: Text(site.area),
                trailing: const Icon(Icons.arrow_forward_rounded),
                onTap: () async {
                  await ref
                      .read(appControllerProvider.notifier)
                      .selectWorkplace(workplace.id, site.id);
                  if (context.mounted) context.go('/auth');
                },
              ),
            )
            .toList(),
      ),
    );
  }
}
