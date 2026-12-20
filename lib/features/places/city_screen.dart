import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/open_city_maps.dart';
import '../../core/utils/open_pickup_maps.dart';
import '../../data/models/meeting_place.dart';
import '../../data/models/world_city.dart';
import '../../data/services/map_camera_prefs.dart';
import '../state/providers.dart';
import 'journey_map_points.dart';

/// Choose the city that frames maps and public pickup landmarks.
class CityScreen extends ConsumerStatefulWidget {
  const CityScreen({super.key});

  @override
  ConsumerState<CityScreen> createState() => _CityScreenState();
}

class _CityScreenState extends ConsumerState<CityScreen> {
  final _searchController = TextEditingController();
  late WorldCity _selected;
  List<WorldCity> _cities = const [];
  List<MeetingPlaceSuggestion> _places = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _selected = ref.read(appControllerProvider.notifier).loadPreferredCity();
    _reload();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _reload() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final notifier = ref.read(appControllerProvider.notifier);
      final cities = await notifier.searchWorldCities(
        query: _searchController.text,
      );
      final landmarkCityId = landmarkCityIdFor(_selected);
      final places = landmarkCityId == null
          ? const <MeetingPlaceSuggestion>[]
          : await notifier.searchMeetingPlaces(
              cityId: landmarkCityId,
              region: _selected.countryCode,
            );
      if (!mounted) return;
      setState(() {
        _cities = cities;
        _places = places;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load cities. Try again shortly.';
      });
    }
  }

  Future<void> _selectCity(WorldCity city) async {
    final notifier = ref.read(appControllerProvider.notifier);
    final undo = await notifier.savePreferredCity(city);
    if (!mounted) return;
    setState(() => _selected = city);
    await _reload();
    if (!mounted) return;
    _showPreferredCitySavedSnack(
      cityName: city.displayLabel,
      undo: undo,
    );
  }

  void _showPreferredCitySavedSnack({
    required String cityName,
    required PreferredCityChangeUndo? undo,
  }) {
    final messenger = ScaffoldMessenger.of(context);
    messenger.hideCurrentSnackBar();
    final clearedLocalMapState = shouldOfferPreferredCityClearUndo(
      snapshot: undo?.clearedLocalMapState,
    );
    final offerSwitchUndo = shouldOfferPreferredCitySwitchUndo(undo: undo);
    messenger.showSnackBar(
      SnackBar(
        content: Text(
          preferredCitySavedSnackMessage(
            cityName: cityName,
            clearedLocalMapState: clearedLocalMapState,
            offerSwitchUndo: offerSwitchUndo,
            previousCityLabel: undo?.previousCity.displayLabel,
          ),
        ),
        duration: preferredCitySavedSnackDuration(
          offerSwitchUndo: offerSwitchUndo,
        ),
        action: offerSwitchUndo
            ? SnackBarAction(
                label: 'Undo',
                onPressed: () {
                  unawaited(() async {
                    await ref
                        .read(appControllerProvider.notifier)
                        .undoPreferredCityChange(undo!);
                    if (!mounted) return;
                    setState(() => _selected = undo.previousCity);
                    await _reload();
                  }());
                },
              )
            : null,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Your city')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: AppConstants.maxFormWidth),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
            children: [
              Text(
                'Coleggo frames the map around where you are, in any town, city or country.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 8),
              Text(
                        'Allow location to see yourself on the map. On an active journey, colleagues can opt in to share approximate pins from Home. Exact home addresses are never shown.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
              ),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'Current city',
                        style: Theme.of(context).textTheme.titleSmall,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _selected.displayLabel,
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                      ),
                      const SizedBox(height: 12),
                      FilledButton.icon(
                        onPressed: () => context.push('/map'),
                        icon: const Icon(Icons.map),
                        label: Text('Open ${_selected.mapTitle} map'),
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: () => openCityInMaps(
                          context,
                          latitude: _selected.latitude,
                          longitude: _selected.longitude,
                          label: _selected.name,
                        ),
                        icon: const Icon(Icons.open_in_new),
                        label: Text('Open ${_selected.name} in external Maps'),
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: _loading
                            ? null
                            : () async {
                                setState(() => _loading = true);
                                final detected = await ref
                                    .read(appControllerProvider.notifier)
                                    .detectPreferredCityFromDevice();
                                if (!mounted) return;
                                if (detected != null) {
                                  setState(() => _selected = detected.city);
                                  await _reload();
                                  if (!mounted) return;
                                  _showPreferredCitySavedSnack(
                                    cityName: detected.city.displayLabel,
                                    undo: detected.undo,
                                  );
                                } else {
                                  setState(() => _loading = false);
                                }
                              },
                        icon: const Icon(Icons.my_location),
                        label: const Text('Use my location'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Text(
                'Search curated cities, or use your location for any town, city or country.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  labelText: 'Search cities',
                  hintText: 'Berlin, Lagos, Sydney…',
                  suffixIcon: IconButton(
                    onPressed: _reload,
                    icon: const Icon(Icons.search),
                    tooltip: 'Search',
                  ),
                ),
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _reload(),
              ),
              const SizedBox(height: 12),
              if (_error != null)
                Text(
                  _error!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Center(child: CircularProgressIndicator()),
                )
              else ...[
                Text(
                  'Cities (${_cities.length})',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 8),
                for (final city in _cities)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Icon(
                      city.id == _selected.id
                          ? Icons.place
                          : Icons.place_outlined,
                      color: city.id == _selected.id
                          ? Theme.of(context).colorScheme.primary
                          : null,
                    ),
                    title: Text(city.name),
                    subtitle: Text(city.countryName),
                    trailing: city.id == _selected.id
                        ? const Text('Selected')
                        : TextButton(
                            onPressed: () => _selectCity(city),
                            child: const Text('Use'),
                          ),
                    onTap: () => _selectCity(city),
                  ),
                if (_cities.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Text('No cities matched that search.'),
                  ),
                const SizedBox(height: 20),
                Text(
                  'Public pickups in ${_selected.name} (${_places.length})',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Curated landmarks only. Never a home address.',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                ),
                const SizedBox(height: 8),
                for (final place in _places)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(place.label),
                    subtitle: Text(place.locality),
                    trailing: IconButton(
                      tooltip: 'Open in Maps',
                      onPressed: () => openPickupInMaps(
                        context,
                        latitude: place.approxLatitude,
                        longitude: place.approxLongitude,
                        label: place.label,
                      ),
                      icon: const Icon(Icons.open_in_new),
                    ),
                  ),
                if (_places.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      'No curated pickups for this city yet. You can still open the city map above.',
                    ),
                  ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
