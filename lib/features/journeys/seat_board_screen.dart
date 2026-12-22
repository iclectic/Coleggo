import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/seat_board_ride.dart';
import '../state/providers.dart';

/// Same-day colleague rides to the shared worksite, with seats still open.
class SeatBoardScreen extends ConsumerStatefulWidget {
  const SeatBoardScreen({super.key});

  @override
  ConsumerState<SeatBoardScreen> createState() => _SeatBoardScreenState();
}

class _SeatBoardScreenState extends ConsumerState<SeatBoardScreen> {
  List<SeatBoardRide> _rides = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_reload);
  }

  Future<void> _reload() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rides = await ref
          .read(appControllerProvider.notifier)
          .loadSeatBoard();
      if (!mounted) return;
      setState(() {
        _rides = rides;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load today\'s rides. Try again shortly.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Today\'s rides')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.maxContentWidth,
          ),
          child: RefreshIndicator(
            onRefresh: _reload,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
              children: [
                Text(
                  'Colleague rides to and from your worksite today. Seats left are places still open on each ride.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 12),
                if (_loading)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 32),
                    child: Center(child: CircularProgressIndicator()),
                  )
                else if (_error != null)
                  Text(
                    _error!,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  )
                else if (_rides.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Text(
                      'No colleague rides are listed for your worksite today.',
                    ),
                  )
                else
                  for (final ride in _rides)
                    Card(
                      child: ListTile(
                        title: Text(
                          ride.isReturnRide
                              ? '${ride.circleName} · Ride home'
                              : '${ride.circleName} · To the worksite',
                        ),
                        subtitle: Text(
                          [
                            ride.departureWindow,
                            if ((ride.meetingPointLabel ?? '')
                                .trim()
                                .isNotEmpty)
                              ride.meetingPointLabel!.trim(),
                            if ((ride.driverFirstName ?? '').trim().isNotEmpty)
                              'Driver ${ride.driverFirstName}',
                            ride.seatsLeft == 0
                                ? 'Full'
                                : '${ride.seatsLeft} seat${ride.seatsLeft == 1 ? '' : 's'} left',
                          ].join(' · '),
                        ),
                        trailing: Text(ride.viewerIsMember ? 'Joined' : 'View'),
                        onTap: () => context.push('/circles/${ride.circleId}'),
                      ),
                    ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
