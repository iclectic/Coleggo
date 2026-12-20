import 'dart:math' as math;

import 'package:latlong2/latlong.dart';

import '../../data/models/location_share_pin.dart';
import '../../data/models/meeting_place.dart';
import '../../data/models/world_city.dart';
import '../../data/services/backend_api_client.dart';

/// Zoom when first focusing a bound meeting pin (during or before pulse).
const double kMeetingPinFocusZoom = 14;

/// Slightly tighter zoom once the pulse settles on the bound meeting pin.
const double kMeetingPinSettleZoom = 15;

/// How long the new-meeting-point pulse runs before the camera settles.
const Duration kMeetingPinPulseDuration = Duration(seconds: 4);

/// Zoom for a focused meeting pin, optionally after the pulse settles.
double meetingPinCameraZoom({required bool settle}) =>
    settle ? kMeetingPinSettleZoom : kMeetingPinFocusZoom;

/// Snack copy after detecting a preferred city from the map screen.
///
/// [cityName] may be a bare name or a full display label such as
/// `Berlin, Germany`.
String cityDetectedSnackMessage(String cityName) =>
    'Maps will frame around $cityName.';

/// Snack copy after saving a preferred city, noting cleared local map state.
///
/// Pass [WorldCity.displayLabel] as [cityName] so same-named cities stay clear.
String preferredCitySavedSnackMessage({
  required String cityName,
  required bool clearedLocalMapState,
  bool offerSwitchUndo = false,
  String? previousCityLabel,
}) {
  final base = clearedLocalMapState
      ? 'Maps will frame around $cityName. Previous search and view cleared.'
      : cityDetectedSnackMessage(cityName);
  if (!offerSwitchUndo) return base;
  final previous = previousCityLabel?.trim() ?? '';
  if (previous.isEmpty) return '$base Tap Undo to switch back.';
  return '$base Tap Undo to switch back to $previous.';
}

/// How long the preferred city-change snack stays when Undo is offered.
const Duration kPreferredCityChangeUndoSnackDuration = Duration(seconds: 6);

/// Default preferred city snack duration without Undo.
const Duration kPreferredCitySavedSnackDuration = Duration(seconds: 4);

/// Snack duration for a preferred city save, longer when Undo is available.
Duration preferredCitySavedSnackDuration({
  required bool offerSwitchUndo,
}) =>
    offerSwitchUndo
        ? kPreferredCityChangeUndoSnackDuration
        : kPreferredCitySavedSnackDuration;


/// Prompt when the device looks nearer a different curated city.
const double kPreferredCityMismatchKm = 80;

/// Great-circle distance in kilometres between two WGS84 points.
double haversineKm(
  double lat1,
  double lng1,
  double lat2,
  double lng2,
) {
  const earthRadiusKm = 6371.0;
  final dLat = _degreesToRadians(lat2 - lat1);
  final dLng = _degreesToRadians(lng2 - lng1);
  final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
      math.cos(_degreesToRadians(lat1)) *
          math.cos(_degreesToRadians(lat2)) *
          math.sin(dLng / 2) *
          math.sin(dLng / 2);
  return 2 * earthRadiusKm * math.asin(math.min(1, math.sqrt(a)));
}

double _degreesToRadians(double degrees) => degrees * math.pi / 180;

/// Whether to offer switching the preferred map city.
bool shouldPromptPreferredCityMismatch({
  required String preferredCityId,
  required String nearestCityId,
  required double distanceFromPreferredKm,
  double thresholdKm = kPreferredCityMismatchKm,
}) {
  if (preferredCityId.isEmpty || nearestCityId.isEmpty) return false;
  if (preferredCityId == nearestCityId) return false;
  return distanceFromPreferredKm >= thresholdKm;
}

/// Banner copy when the device looks nearer another curated city.
String preferredCityMismatchMessage({
  required String preferredCityName,
  required String nearerCityName,
}) =>
    'You appear nearer to $nearerCityName than $preferredCityName. Switch the map?';

/// Relative age for a journey location-share pin.
String? locationShareAgeLabel(
  DateTime? sharedAt, {
  DateTime? now,
  bool stale = false,
}) {
  if (sharedAt == null) return stale ? 'stale' : null;
  final delta = (now ?? DateTime.now()).toUtc().difference(sharedAt.toUtc());
  if (delta.isNegative || delta.inSeconds < 45) {
    return stale ? 'stale · just now' : 'just now';
  }
  final age = delta.inMinutes < 60
      ? '${delta.inMinutes} min ago'
      : delta.inHours < 24
          ? '${delta.inHours} h ago'
          : '${delta.inDays} d ago';
  return stale ? 'stale · $age' : age;
}

/// Chip label for a peer (or self) location pin on the city map.
String peerMapPinChipLabel({
  required String firstName,
  required bool isMe,
  DateTime? sharedAt,
  bool stale = false,
  DateTime? now,
}) {
  final name = isMe ? '$firstName (you)' : firstName;
  final age = locationShareAgeLabel(sharedAt, now: now, stale: stale);
  if (age == null || age.isEmpty) return name;
  return '$name · $age';
}

/// How often city-map peer age labels recompute while the map stays open.
const Duration kPeerPinAgeRefreshInterval = Duration(seconds: 30);

/// Whether the city map should tick age labels for these pins.
bool shouldRefreshPeerPinAgeLabels(Iterable<LocationSharePin> pins) {
  for (final pin in pins) {
    if (pin.sharedAt != null || pin.stale) return true;
  }
  return false;
}

/// Whether the city map should quietly reload journey location shares.
bool shouldPollJourneyLocationShares({
  required bool backendEnabled,
  required bool hasJourney,
}) =>
    backendEnabled && hasJourney;

/// Whether the shared age/share timer should run on the city map.
bool shouldRunPeerPinRefreshTimer({
  required bool backendEnabled,
  required bool hasJourney,
  required Iterable<LocationSharePin> pins,
  bool appInForeground = true,
  bool mapRouteCovered = false,
}) {
  if (!appInForeground || mapRouteCovered) return false;
  if (shouldPollJourneyLocationShares(
    backendEnabled: backendEnabled,
    hasJourney: hasJourney,
  )) {
    return true;
  }
  return shouldRefreshPeerPinAgeLabels(pins);
}

/// Whether share polling should wait out a rate-limit backoff window.
bool shouldSkipSharePollForBackoff({
  required DateTime now,
  DateTime? backoffUntil,
}) {
  if (backoffUntil == null) return false;
  return now.isBefore(backoffUntil);
}

/// How long to pause share polls after a 429 / Retry-After style message.
Duration mapSharePollBackoffDuration(String? rateLimitMessage) {
  final seconds = outboxRetryDelaySeconds(
    rateLimitMessage,
    fallback: 60,
    cap: 120,
  );
  return Duration(seconds: seconds);
}

/// Quiet chip copy while share polling is paused for a rate limit.
String? mapSharePollBackoffChipLabel({
  required DateTime now,
  DateTime? backoffUntil,
}) {
  if (backoffUntil == null) return null;
  final remaining = backoffUntil.difference(now);
  if (remaining.inSeconds <= 0) return null;
  final secs = remaining.inSeconds;
  if (secs == 1) return 'Colleague pins paused · 1 s';
  if (secs < 60) return 'Colleague pins paused · $secs s';
  final mins = (secs + 59) ~/ 60;
  return mins == 1
      ? 'Colleague pins paused · about 1 min'
      : 'Colleague pins paused · about $mins min';
}

/// Filter curated public pickups by a free-text landmark query.
List<MeetingPlaceSuggestion> filterPlacesByLandmarkQuery(
  List<MeetingPlaceSuggestion> places, {
  required String query,
}) {
  final needle = query.trim().toLowerCase();
  if (needle.isEmpty) return places;
  return places
      .where(
        (place) =>
            place.label.toLowerCase().contains(needle) ||
            place.locality.toLowerCase().contains(needle),
      )
      .toList();
}

/// Whether the city-map camera should tighten onto landmark filter hits.
bool shouldFitLandmarkFilterCamera({
  required String query,
  required List<MeetingPlaceSuggestion> filtered,
}) {
  return query.trim().isNotEmpty && filtered.isNotEmpty;
}

/// Quiet copy when a landmark filter is active but matches no public pickups.
String? landmarkFilterEmptyLabel({
  required String query,
  required List<MeetingPlaceSuggestion> filtered,
}) {
  if (query.trim().isEmpty || filtered.isNotEmpty) return null;
  return 'No matching public pickups · Clear';
}

/// Snackbar copy after the city-map landmark filter is cleared.
String landmarkFilterClearedSnackMessage() => 'Public pickup filter cleared.';

/// Quiet distance copy for a suggested landmark from the ranking origin.
String landmarkSuggestionDistanceLabel(double km) {
  if (km < 0.5) return 'under 1 km';
  if (km < 9.5) {
    final tenths = (km * 10).round() / 10;
    if (tenths == tenths.roundToDouble()) {
      return '${tenths.round()} km';
    }
    return '${tenths.toStringAsFixed(1)} km';
  }
  return '${km.round()} km';
}

/// Soft cap for landmark names inside suggestion chips.
const int kLandmarkSuggestionLabelMaxChars = 28;

/// Shorten a curated landmark label for a compact city-map chip.
String shortenLandmarkSuggestionLabel(
  String label, {
  int maxChars = kLandmarkSuggestionLabelMaxChars,
}) {
  final trimmed = label.trim();
  if (maxChars < 4 || trimmed.length <= maxChars) return trimmed;
  final slice = trimmed.substring(0, maxChars);
  final space = slice.lastIndexOf(' ');
  final head = space >= 12 ? slice.substring(0, space) : slice.trimRight();
  return '$head…';
}

/// Full curated label for a tooltip when the chip text was shortened.
String? landmarkSuggestionTooltipLabel(
  MeetingPlaceSuggestion place, {
  int maxLabelChars = kLandmarkSuggestionLabelMaxChars,
}) {
  final full = place.label.trim();
  final short = shortenLandmarkSuggestionLabel(
    full,
    maxChars: maxLabelChars,
  );
  if (short == full) return null;
  return full;
}

/// Camera centre when a spelling suggestion is applied on the city map.
LatLng landmarkSuggestionCameraPoint(MeetingPlaceSuggestion place) =>
    LatLng(place.approxLatitude, place.approxLongitude);

/// Zoom used when focusing the map on an applied spelling suggestion.
const double kLandmarkSuggestionFocusZoom = kMeetingPinFocusZoom;

/// Whether applying a spelling suggestion should open the landmark sheet.
bool shouldOpenLandmarkSheetForSuggestion({
  required MeetingPlaceSuggestion? focusPlace,
}) =>
    focusPlace != null;

/// Whether the city-map landmark filter may move the camera.
bool shouldScheduleLandmarkFilterFit({
  required bool landmarkSheetOpen,
}) =>
    !landmarkSheetOpen;

/// Whether to re-run the landmark filter camera fit after a detail sheet closes.
///
/// Always true so an empty filter restores the city-map overview, while a
/// non-empty filter re-frames matching curated pickups.
bool shouldRefitLandmarkFilterAfterSheet({
  required String query,
}) {
  // Query retained for callers/tests that assert overview vs filter framing.
  query.trim();
  return true;
}

/// Whether closing the detail sheet should restore the full city-map overview.
bool shouldRestoreLandmarkFilterOverviewAfterSheet({
  required String query,
}) =>
    query.trim().isEmpty;

/// Whether to restore the camera captured before the landmark sheet opened.
bool shouldRestoreRememberedMapCamera({
  required String query,
  required bool hasRememberedCamera,
}) =>
    shouldRestoreLandmarkFilterOverviewAfterSheet(query: query) &&
    hasRememberedCamera;

/// Snapshot of city-map centre, zoom and rotation before a landmark sheet.
typedef RememberedMapCamera = ({
  LatLng center,
  double zoom,
  double rotation,
});

/// Build a remembered camera snapshot for restore after a landmark sheet.
RememberedMapCamera rememberedMapCamera({
  required LatLng center,
  required double zoom,
  required double rotation,
}) =>
    (center: center, zoom: zoom, rotation: rotation);

/// Encode a remembered camera for local persistence.
Map<String, Object> encodeRememberedMapCamera(RememberedMapCamera camera) => {
      'lat': camera.center.latitude,
      'lng': camera.center.longitude,
      'zoom': camera.zoom,
      'rotation': camera.rotation,
    };

/// Decode a remembered camera from local persistence.
RememberedMapCamera? decodeRememberedMapCamera(Object? raw) {
  if (raw is! Map) return null;
  final lat = raw['lat'];
  final lng = raw['lng'];
  final zoom = raw['zoom'];
  final rotation = raw['rotation'];
  if (lat is! num || lng is! num || zoom is! num || rotation is! num) {
    return null;
  }
  return rememberedMapCamera(
    center: LatLng(lat.toDouble(), lng.toDouble()),
    zoom: zoom.toDouble(),
    rotation: rotation.toDouble(),
  );
}

/// Whether to restore a persisted city-map camera on load.
bool shouldRestorePersistedMapCamera({
  required String query,
  required bool hasPersistedCamera,
}) =>
    query.trim().isEmpty && hasPersistedCamera;

/// How long the animated restore of a remembered city-map camera runs.
const Duration kLandmarkCameraRestoreDuration = Duration(milliseconds: 450);

/// Whether restoring the remembered camera should animate.
///
/// Snap instantly when the traveller prefers reduced motion.
bool shouldAnimateRememberedMapCameraRestore({
  required bool prefersReducedMotion,
}) =>
    !prefersReducedMotion;

/// Chip label for a suggested landmark spelling on a filter miss.
String landmarkFilterSuggestionChipLabel(
  MeetingPlaceSuggestion place, {
  double? distanceKm,
  int maxLabelChars = kLandmarkSuggestionLabelMaxChars,
}) {
  final shortLabel = shortenLandmarkSuggestionLabel(
    place.label,
    maxChars: maxLabelChars,
  );
  final base = 'Try $shortLabel';
  if (distanceKm == null) return base;
  return '$base · ${landmarkSuggestionDistanceLabel(distanceKm)}';
}

int _landmarkTokenDistance(String a, String b) {
  if (a == b) return 0;
  if (a.isEmpty) return b.length;
  if (b.isEmpty) return a.length;
  final rows = List<List<int>>.generate(
    a.length + 1,
    (i) => List<int>.filled(b.length + 1, 0),
  );
  for (var i = 0; i <= a.length; i++) {
    rows[i][0] = i;
  }
  for (var j = 0; j <= b.length; j++) {
    rows[0][j] = j;
  }
  for (var i = 1; i <= a.length; i++) {
    for (var j = 1; j <= b.length; j++) {
      final cost = a[i - 1] == b[j - 1] ? 0 : 1;
      final deletion = rows[i - 1][j] + 1;
      final insertion = rows[i][j - 1] + 1;
      final substitution = rows[i - 1][j - 1] + cost;
      rows[i][j] = [
        deletion,
        insertion,
        substitution,
      ].reduce((value, next) => value < next ? value : next);
    }
  }
  return rows[a.length][b.length];
}

Iterable<String> _landmarkSearchTokens(String value) {
  return value
      .toLowerCase()
      .split(RegExp(r'[^a-z0-9äöüßàáâãåæçèéêëìíîïñòóôõøùúûüýÿ]+'))
      .where((token) => token.isNotEmpty);
}

int? _landmarkSuggestionScore(String needle, MeetingPlaceSuggestion place) {
  if (needle.length < 3) return null;
  var best = 1 << 20;
  for (final token in [
    ..._landmarkSearchTokens(place.label),
    ..._landmarkSearchTokens(place.locality),
  ]) {
    final direct = _landmarkTokenDistance(needle, token);
    if (direct < best) best = direct;
    if (token.length > needle.length) {
      final head = token.substring(0, needle.length);
      final headDistance = _landmarkTokenDistance(needle, head);
      if (headDistance < best) best = headDistance;
    }
  }
  final maxDistance = needle.length >= 6 ? 2 : 1;
  if (best > maxDistance) return null;
  return best;
}

/// Default radius when capping spelling suggestions to nearby curated hits.
const double kLandmarkSuggestionMaxDistanceKm = 40;

/// Ranking origin for landmark spelling suggestions: device when known, else city.
LatLng landmarkSuggestionNearPoint({
  required WorldCity city,
  LatLng? devicePoint,
}) {
  return devicePoint ?? LatLng(city.latitude, city.longitude);
}

/// Suggest curated landmarks when an exact filter miss looks like a typo.
///
/// When [nearLatitude]/[nearLongitude] are set, candidates beyond
/// [maxDistanceKm] are dropped and remaining ties prefer nearer hits.
List<MeetingPlaceSuggestion> suggestLandmarkSpellings(
  List<MeetingPlaceSuggestion> places, {
  required String query,
  int limit = 3,
  double? nearLatitude,
  double? nearLongitude,
  double maxDistanceKm = kLandmarkSuggestionMaxDistanceKm,
}) {
  final needle = query.trim().toLowerCase();
  if (needle.length < 3 || limit <= 0) return const [];
  final scored = <({MeetingPlaceSuggestion place, int score, double km})>[];
  for (final place in places) {
    final score = _landmarkSuggestionScore(needle, place);
    if (score == null) continue;
    final km = nearLatitude == null || nearLongitude == null
        ? 0.0
        : haversineKm(
            nearLatitude,
            nearLongitude,
            place.approxLatitude,
            place.approxLongitude,
          );
    if (nearLatitude != null &&
        nearLongitude != null &&
        km > maxDistanceKm) {
      continue;
    }
    scored.add((place: place, score: score, km: km));
  }
  scored.sort((a, b) {
    final byScore = a.score.compareTo(b.score);
    if (byScore != 0) return byScore;
    final byDistance = a.km.compareTo(b.km);
    if (byDistance != 0) return byDistance;
    return a.place.label.compareTo(b.place.label);
  });
  return scored.take(limit).map((entry) => entry.place).toList();
}

/// Map points for a landmark-filter camera fit (filtered public pickups only).
List<LatLng> landmarkFilterCameraPoints(
  List<MeetingPlaceSuggestion> filtered,
) {
  return filtered
      .map(
        (place) => LatLng(place.approxLatitude, place.approxLongitude),
      )
      .toList();
}

/// Keep the city-centre pin out of the camera fit when the device is elsewhere.
bool shouldIncludePreferredCityCentreInCameraFit({
  required double? distanceFromDeviceKm,
  double thresholdKm = kPreferredCityMismatchKm,
}) {
  if (distanceFromDeviceKm == null) return true;
  return distanceFromDeviceKm < thresholdKm;
}

/// Collects map centres for the city map camera fit.
List<LatLng> buildJourneyMapPoints({
  required WorldCity city,
  LatLng? devicePoint,
  double? meetingPlaceLatitude,
  double? meetingPlaceLongitude,
  double? worksiteLatitude,
  double? worksiteLongitude,
  List<LocationSharePin> pins = const [],
  List<MeetingPlaceSuggestion> curatedPlaces = const [],
  bool includeCityCentre = true,
}) {
  return <LatLng>[
    if (includeCityCentre) LatLng(city.latitude, city.longitude),
    ?devicePoint,
    if (meetingPlaceLatitude != null && meetingPlaceLongitude != null)
      LatLng(meetingPlaceLatitude, meetingPlaceLongitude),
    if (worksiteLatitude != null && worksiteLongitude != null)
      LatLng(worksiteLatitude, worksiteLongitude),
    ...pins.map(
      (pin) => LatLng(pin.approxLatitude, pin.approxLongitude),
    ),
    ...curatedPlaces.map(
      (place) => LatLng(place.approxLatitude, place.approxLongitude),
    ),
  ];
}

/// Prefer catalogue landmarks that are not the same pin as the agreed journey pickup.
List<MeetingPlaceSuggestion> filterCuratedPlacesForMap({
  required List<MeetingPlaceSuggestion> places,
  double? agreedLatitude,
  double? agreedLongitude,
  String? agreedPlaceId,
  String? highlightedPlaceId,
}) {
  return places.where((place) {
    if (highlightedPlaceId != null &&
        highlightedPlaceId.isNotEmpty &&
        place.id == highlightedPlaceId) {
      return false;
    }
    if (agreedPlaceId != null &&
        agreedPlaceId.isNotEmpty &&
        place.id == agreedPlaceId) {
      return false;
    }
    if (agreedLatitude == null || agreedLongitude == null) return true;
    final sameLat =
        (place.approxLatitude - agreedLatitude).abs() < 0.00005;
    final sameLng =
        (place.approxLongitude - agreedLongitude).abs() < 0.00005;
    return !(sameLat && sameLng);
  }).toList();
}

/// Resolve the Circle meeting-point landmark to highlight on the city map.
MeetingPlaceSuggestion? resolveHighlightedMeetingPlace({
  required List<MeetingPlaceSuggestion> places,
  String? placeId,
  String? label,
  double? latitude,
  double? longitude,
}) {
  if (placeId != null && placeId.isNotEmpty) {
    for (final place in places) {
      if (place.id == placeId) return place;
    }
  }
  if (latitude != null && longitude != null) {
    for (final place in places) {
      final sameLat = (place.approxLatitude - latitude).abs() < 0.00005;
      final sameLng = (place.approxLongitude - longitude).abs() < 0.00005;
      if (sameLat && sameLng) return place;
    }
    final fallbackLabel = (label ?? '').trim();
    if (fallbackLabel.isNotEmpty) {
      return MeetingPlaceSuggestion(
        id: placeId ?? 'circle-meeting',
        label: fallbackLabel,
        locality: 'Meeting point',
        approxLatitude: latitude,
        approxLongitude: longitude,
      );
    }
  }
  return null;
}
