import 'package:coleggo/data/models/location_share_pin.dart';
import 'package:coleggo/data/models/meeting_place.dart';
import 'package:coleggo/data/models/world_city.dart';
import 'package:coleggo/features/places/journey_map_points.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

void main() {
  const berlin = WorldCity(
    id: 'de-berlin',
    name: 'Berlin',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 52.52,
    longitude: 13.405,
    timeZone: 'Europe/Berlin',
  );

  const hbf = MeetingPlaceSuggestion(
    id: 'de-ber-hbf',
    label: 'Berlin Hauptbahnhof Europaplatz entrance',
    locality: 'Berlin',
    approxLatitude: 52.5251,
    approxLongitude: 13.3694,
    region: 'DE',
    cityId: 'de-berlin',
  );

  const alexanderplatz = MeetingPlaceSuggestion(
    id: 'de-ber-alexanderplatz',
    label: 'Alexanderplatz public square edge',
    locality: 'Berlin',
    approxLatitude: 52.5219,
    approxLongitude: 13.4132,
    region: 'DE',
    cityId: 'de-berlin',
  );

  test('buildJourneyMapPoints always includes the preferred city centre', () {
    final points = buildJourneyMapPoints(city: berlin);
    expect(points, hasLength(1));
    expect(points.first.latitude, 52.52);
    expect(points.first.longitude, 13.405);
  });

  test('buildJourneyMapPoints includes pickup, worksite, device, peers and curated places',
      () {
    final points = buildJourneyMapPoints(
      city: berlin,
      devicePoint: const LatLng(52.53, 13.41),
      meetingPlaceLatitude: 52.525,
      meetingPlaceLongitude: 13.369,
      worksiteLatitude: 52.51,
      worksiteLongitude: 13.39,
      pins: const [
        LocationSharePin(
          profileId: 'p1',
          firstName: 'Alex',
          initials: 'A',
          approxLatitude: 52.515,
          approxLongitude: 13.4,
          sharedAt: null,
          isMe: false,
        ),
      ],
      curatedPlaces: const [alexanderplatz],
    );
    expect(points, hasLength(6));
    expect(points.map((p) => p.latitude).toList(), containsAll([
      52.52,
      52.53,
      52.525,
      52.51,
      52.515,
      52.5219,
    ]));
  });

  test('filterCuratedPlacesForMap drops the agreed journey pickup duplicate', () {
    final filtered = filterCuratedPlacesForMap(
      places: const [hbf, alexanderplatz],
      agreedLatitude: hbf.approxLatitude,
      agreedLongitude: hbf.approxLongitude,
      agreedPlaceId: hbf.id,
    );
    expect(filtered, hasLength(1));
    expect(filtered.single.id, alexanderplatz.id);
  });

  test('resolveHighlightedMeetingPlace finds catalogue id or coordinate match',
      () {
    expect(
      resolveHighlightedMeetingPlace(
        places: const [hbf, alexanderplatz],
        placeId: hbf.id,
      )?.label,
      contains('Hauptbahnhof'),
    );
    expect(
      resolveHighlightedMeetingPlace(
        places: const [hbf, alexanderplatz],
        latitude: alexanderplatz.approxLatitude,
        longitude: alexanderplatz.approxLongitude,
      )?.id,
      alexanderplatz.id,
    );
    expect(
      resolveHighlightedMeetingPlace(
        places: const [hbf],
        placeId: 'missing',
        label: 'Custom public plaza',
        latitude: 52.5,
        longitude: 13.4,
      )?.label,
      'Custom public plaza',
    );
  });

  test('filterCuratedPlacesForMap also drops the highlighted Circle pin', () {
    final filtered = filterCuratedPlacesForMap(
      places: const [hbf, alexanderplatz],
      highlightedPlaceId: alexanderplatz.id,
    );
    expect(filtered.map((place) => place.id), [hbf.id]);
  });

  test('meetingPinCameraZoom tightens after the pulse settles', () {
    expect(meetingPinCameraZoom(settle: false), kMeetingPinFocusZoom);
    expect(meetingPinCameraZoom(settle: true), kMeetingPinSettleZoom);
    expect(kMeetingPinSettleZoom, greaterThan(kMeetingPinFocusZoom));
    expect(kMeetingPinPulseDuration, const Duration(seconds: 4));
  });

  test('cityDetectedSnackMessage names the framed city', () {
    expect(
      cityDetectedSnackMessage('Berlin'),
      'Maps will frame around Berlin.',
    );
    expect(
      preferredCitySavedSnackMessage(
        cityName: 'Berlin',
        clearedLocalMapState: false,
      ),
      'Maps will frame around Berlin.',
    );
    expect(
      preferredCitySavedSnackMessage(
        cityName: 'Berlin',
        clearedLocalMapState: true,
      ),
      'Maps will frame around Berlin. Previous search and view cleared.',
    );
    expect(
      preferredCitySavedSnackMessage(
        cityName: 'Berlin, Germany',
        clearedLocalMapState: false,
      ),
      'Maps will frame around Berlin, Germany.',
    );
    expect(
      preferredCitySavedSnackMessage(
        cityName: 'Berlin',
        clearedLocalMapState: false,
        offerSwitchUndo: true,
      ),
      'Maps will frame around Berlin. Tap Undo to switch back.',
    );
    expect(
      preferredCitySavedSnackMessage(
        cityName: 'Berlin',
        clearedLocalMapState: true,
        offerSwitchUndo: true,
        previousCityLabel: 'Munich, Germany',
      ),
      'Maps will frame around Berlin. Previous search and view cleared. '
      'Tap Undo to switch back to Munich, Germany.',
    );
    expect(
      preferredCitySavedSnackDuration(offerSwitchUndo: false),
      kPreferredCitySavedSnackDuration,
    );
    expect(
      preferredCitySavedSnackDuration(offerSwitchUndo: true),
      kPreferredCityChangeUndoSnackDuration,
    );
    expect(
      kPreferredCityChangeUndoSnackDuration,
      greaterThan(kPreferredCitySavedSnackDuration),
    );
  });

  test('haversineKm is near zero for identical points', () {
    expect(haversineKm(52.52, 13.405, 52.52, 13.405), closeTo(0, 0.01));
  });

  test('haversineKm roughly matches London to Berlin', () {
    // London ~51.507, -0.128; Berlin ~52.52, 13.405 ≈ 930 km
    final km = haversineKm(51.507, -0.128, 52.52, 13.405);
    expect(km, greaterThan(850));
    expect(km, lessThan(1000));
  });

  test('shouldPromptPreferredCityMismatch requires a different nearer city', () {
    expect(
      shouldPromptPreferredCityMismatch(
        preferredCityId: 'uk-london',
        nearestCityId: 'uk-london',
        distanceFromPreferredKm: 200,
      ),
      isFalse,
    );
    expect(
      shouldPromptPreferredCityMismatch(
        preferredCityId: 'uk-london',
        nearestCityId: 'de-berlin',
        distanceFromPreferredKm: 50,
      ),
      isFalse,
    );
    expect(
      shouldPromptPreferredCityMismatch(
        preferredCityId: 'uk-london',
        nearestCityId: 'de-berlin',
        distanceFromPreferredKm: 80,
      ),
      isTrue,
    );
    expect(
      preferredCityMismatchMessage(
        preferredCityName: 'London',
        nearerCityName: 'Berlin',
      ),
      'You appear nearer to Berlin than London. Switch the map?',
    );
  });

  test('peerMapPinChipLabel includes share freshness age', () {
    final now = DateTime.utc(2026, 12, 15, 12);
    expect(
      peerMapPinChipLabel(
        firstName: 'Alex',
        isMe: false,
        sharedAt: now.subtract(const Duration(minutes: 3)),
        now: now,
      ),
      'Alex · 3 min ago',
    );
    expect(
      peerMapPinChipLabel(
        firstName: 'Sam',
        isMe: true,
        sharedAt: now.subtract(const Duration(hours: 2)),
        stale: true,
        now: now,
      ),
      'Sam (you) · stale · 2 h ago',
    );
    expect(
      locationShareAgeLabel(null, stale: true),
      'stale',
    );
  });

  test('shouldRefreshPeerPinAgeLabels only when pins have age signals', () {
    expect(shouldRefreshPeerPinAgeLabels(const []), isFalse);
    expect(
      shouldRefreshPeerPinAgeLabels(const [
        LocationSharePin(
          profileId: 'p1',
          firstName: 'Alex',
          initials: 'A',
          approxLatitude: 52.5,
          approxLongitude: 13.4,
          sharedAt: null,
          isMe: false,
        ),
      ]),
      isFalse,
    );
    expect(
      shouldRefreshPeerPinAgeLabels([
        LocationSharePin(
          profileId: 'p1',
          firstName: 'Alex',
          initials: 'A',
          approxLatitude: 52.5,
          approxLongitude: 13.4,
          sharedAt: DateTime.utc(2026, 12, 15),
          isMe: false,
        ),
      ]),
      isTrue,
    );
    expect(kPeerPinAgeRefreshInterval, const Duration(seconds: 30));
  });

  test('shouldPollJourneyLocationShares requires backend journey context', () {
    expect(
      shouldPollJourneyLocationShares(
        backendEnabled: false,
        hasJourney: true,
      ),
      isFalse,
    );
    expect(
      shouldPollJourneyLocationShares(
        backendEnabled: true,
        hasJourney: false,
      ),
      isFalse,
    );
    expect(
      shouldPollJourneyLocationShares(
        backendEnabled: true,
        hasJourney: true,
      ),
      isTrue,
    );
    expect(
      shouldRunPeerPinRefreshTimer(
        backendEnabled: true,
        hasJourney: true,
        pins: const [],
      ),
      isTrue,
    );
    expect(
      shouldRunPeerPinRefreshTimer(
        backendEnabled: false,
        hasJourney: false,
        pins: const [],
      ),
      isFalse,
    );
    expect(
      shouldRunPeerPinRefreshTimer(
        backendEnabled: true,
        hasJourney: true,
        pins: const [],
        appInForeground: false,
      ),
      isFalse,
    );
    expect(
      shouldRunPeerPinRefreshTimer(
        backendEnabled: true,
        hasJourney: true,
        pins: const [],
        mapRouteCovered: true,
      ),
      isFalse,
    );
  });

  test('map share poll backoff honours Retry-After style wait copy', () {
    final now = DateTime.utc(2026, 12, 15, 12);
    expect(
      shouldSkipSharePollForBackoff(
        now: now,
        backoffUntil: now.add(const Duration(seconds: 30)),
      ),
      isTrue,
    );
    expect(
      shouldSkipSharePollForBackoff(
        now: now.add(const Duration(seconds: 31)),
        backoffUntil: now.add(const Duration(seconds: 30)),
      ),
      isFalse,
    );
    expect(
      mapSharePollBackoffDuration('Too many requests. Please wait 45 seconds.'),
      const Duration(seconds: 45),
    );
    expect(
      mapSharePollBackoffDuration(null),
      const Duration(seconds: 60),
    );
    expect(
      mapSharePollBackoffChipLabel(
        now: now,
        backoffUntil: now.add(const Duration(seconds: 12)),
      ),
      'Colleague pins paused · 12 s',
    );
    expect(
      mapSharePollBackoffChipLabel(
        now: now,
        backoffUntil: now.add(const Duration(seconds: 90)),
      ),
      'Colleague pins paused · about 2 min',
    );
    expect(
      mapSharePollBackoffChipLabel(now: now, backoffUntil: now),
      isNull,
    );
  });

  test('filterPlacesByLandmarkQuery matches label or locality', () {
    expect(
      filterPlacesByLandmarkQuery(const [hbf, alexanderplatz], query: '')
          .map((place) => place.id),
      [hbf.id, alexanderplatz.id],
    );
    expect(
      filterPlacesByLandmarkQuery(
        const [hbf, alexanderplatz],
        query: 'hauptbahnhof',
      ).map((place) => place.id),
      [hbf.id],
    );
    expect(
      filterPlacesByLandmarkQuery(
        const [hbf, alexanderplatz],
        query: 'Berlin',
      ).map((place) => place.id),
      [hbf.id, alexanderplatz.id],
    );
  });

  test('landmark filter camera fits only when the query has hits', () {
    expect(
      shouldFitLandmarkFilterCamera(query: '', filtered: const [hbf]),
      isFalse,
    );
    expect(
      shouldFitLandmarkFilterCamera(query: 'haupt', filtered: const []),
      isFalse,
    );
    expect(
      shouldFitLandmarkFilterCamera(query: 'haupt', filtered: const [hbf]),
      isTrue,
    );
    expect(
      landmarkFilterCameraPoints(const [hbf, alexanderplatz]),
      [
        LatLng(hbf.approxLatitude, hbf.approxLongitude),
        LatLng(
          alexanderplatz.approxLatitude,
          alexanderplatz.approxLongitude,
        ),
      ],
    );
  });

  test('landmarkFilterEmptyLabel is quiet when the filter misses', () {
    expect(
      landmarkFilterEmptyLabel(query: '', filtered: const []),
      isNull,
    );
    expect(
      landmarkFilterEmptyLabel(query: 'haupt', filtered: const [hbf]),
      isNull,
    );
    expect(
      landmarkFilterEmptyLabel(query: 'xyz', filtered: const []),
      'No matching public pickups · Clear',
    );
  });

  test('landmarkFilterClearedSnackMessage invites undo', () {
    expect(
      landmarkFilterClearedSnackMessage(),
      'Public pickup filter cleared.',
    );
  });

  test('suggestLandmarkSpellings offers nearby curated labels on a miss', () {
    expect(
      suggestLandmarkSpellings(
        const [hbf, alexanderplatz],
        query: 'alexanderplaz',
      ).map((place) => place.id),
      [alexanderplatz.id],
    );
    expect(
      suggestLandmarkSpellings(
        const [hbf, alexanderplatz],
        query: 'haupbahnhof',
      ).map((place) => place.id),
      [hbf.id],
    );
    expect(
      suggestLandmarkSpellings(
        const [hbf, alexanderplatz],
        query: 'xyz',
      ),
      isEmpty,
    );
    expect(
      shortenLandmarkSuggestionLabel(hbf.label),
      'Berlin Hauptbahnhof…',
    );
    expect(
      shortenLandmarkSuggestionLabel('Short stop'),
      'Short stop',
    );
    expect(
      landmarkFilterSuggestionChipLabel(hbf),
      'Try Berlin Hauptbahnhof…',
    );
    expect(
      landmarkSuggestionDistanceLabel(0.2),
      'under 1 km',
    );
    expect(
      landmarkSuggestionDistanceLabel(1.4),
      '1.4 km',
    );
    expect(
      landmarkSuggestionDistanceLabel(12.2),
      '12 km',
    );
    expect(
      landmarkFilterSuggestionChipLabel(hbf, distanceKm: 1.4),
      'Try Berlin Hauptbahnhof… · 1.4 km',
    );
    expect(
      landmarkSuggestionTooltipLabel(hbf),
      hbf.label,
    );
    expect(
      landmarkSuggestionTooltipLabel(
        const MeetingPlaceSuggestion(
          id: 'short',
          label: 'Short stop',
          locality: 'Berlin',
          approxLatitude: 52.52,
          approxLongitude: 13.4,
        ),
      ),
      isNull,
    );
    expect(
      landmarkSuggestionCameraPoint(hbf),
      LatLng(hbf.approxLatitude, hbf.approxLongitude),
    );
    expect(kLandmarkSuggestionFocusZoom, kMeetingPinFocusZoom);
    expect(
      shouldOpenLandmarkSheetForSuggestion(focusPlace: hbf),
      isTrue,
    );
    expect(
      shouldOpenLandmarkSheetForSuggestion(focusPlace: null),
      isFalse,
    );
    expect(
      shouldScheduleLandmarkFilterFit(landmarkSheetOpen: false),
      isTrue,
    );
    expect(
      shouldScheduleLandmarkFilterFit(landmarkSheetOpen: true),
      isFalse,
    );
    expect(
      shouldRefitLandmarkFilterAfterSheet(query: 'haupt'),
      isTrue,
    );
    expect(
      shouldRefitLandmarkFilterAfterSheet(query: '  '),
      isTrue,
    );
    expect(
      shouldRestoreLandmarkFilterOverviewAfterSheet(query: 'haupt'),
      isFalse,
    );
    expect(
      shouldRestoreLandmarkFilterOverviewAfterSheet(query: '  '),
      isTrue,
    );
    expect(
      shouldRestoreRememberedMapCamera(
        query: '  ',
        hasRememberedCamera: true,
      ),
      isTrue,
    );
    expect(
      shouldRestoreRememberedMapCamera(
        query: 'haupt',
        hasRememberedCamera: true,
      ),
      isFalse,
    );
    expect(
      shouldRestoreRememberedMapCamera(
        query: '  ',
        hasRememberedCamera: false,
      ),
      isFalse,
    );
    expect(
      rememberedMapCamera(
        center: const LatLng(52.52, 13.405),
        zoom: 12,
        rotation: 15,
      ),
      (
        center: const LatLng(52.52, 13.405),
        zoom: 12.0,
        rotation: 15.0,
      ),
    );
    expect(kLandmarkCameraRestoreDuration, const Duration(milliseconds: 450));
    expect(
      shouldAnimateRememberedMapCameraRestore(prefersReducedMotion: false),
      isTrue,
    );
    expect(
      shouldAnimateRememberedMapCameraRestore(prefersReducedMotion: true),
      isFalse,
    );
    final encoded = encodeRememberedMapCamera(
      rememberedMapCamera(
        center: const LatLng(52.52, 13.405),
        zoom: 12,
        rotation: 15,
      ),
    );
    expect(
      decodeRememberedMapCamera(encoded),
      rememberedMapCamera(
        center: const LatLng(52.52, 13.405),
        zoom: 12,
        rotation: 15,
      ),
    );
    expect(decodeRememberedMapCamera({'lat': 1}), isNull);
    expect(
      shouldRestorePersistedMapCamera(
        query: '  ',
        hasPersistedCamera: true,
      ),
      isTrue,
    );
    expect(
      shouldRestorePersistedMapCamera(
        query: 'haupt',
        hasPersistedCamera: true,
      ),
      isFalse,
    );
  });

  test('suggestLandmarkSpellings prefers nearer curated hits', () {
    const distantHbf = MeetingPlaceSuggestion(
      id: 'de-muc-hbf',
      label: 'München Hauptbahnhof entrance',
      locality: 'Munich',
      approxLatitude: 48.1402,
      approxLongitude: 11.5600,
      region: 'DE',
      cityId: 'de-munich',
    );
    expect(
      suggestLandmarkSpellings(
        const [distantHbf, hbf],
        query: 'haupbahnhof',
        nearLatitude: berlin.latitude,
        nearLongitude: berlin.longitude,
      ).map((place) => place.id),
      [hbf.id],
    );
    expect(
      suggestLandmarkSpellings(
        const [distantHbf],
        query: 'haupbahnhof',
        nearLatitude: berlin.latitude,
        nearLongitude: berlin.longitude,
        maxDistanceKm: 40,
      ),
      isEmpty,
    );
  });

  test('landmarkSuggestionNearPoint prefers the device when available', () {
    expect(
      landmarkSuggestionNearPoint(city: berlin),
      LatLng(berlin.latitude, berlin.longitude),
    );
    const device = LatLng(52.53, 13.41);
    expect(
      landmarkSuggestionNearPoint(city: berlin, devicePoint: device),
      device,
    );
    final near = landmarkSuggestionNearPoint(
      city: berlin,
      devicePoint: device,
    );
    expect(
      suggestLandmarkSpellings(
        const [hbf, alexanderplatz],
        query: 'alexanderplaz',
        nearLatitude: near.latitude,
        nearLongitude: near.longitude,
      ).map((place) => place.id),
      [alexanderplatz.id],
    );
  });
}
