import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';

import '../../app/route_observer.dart';
import '../../data/models/commute_circle.dart';
import '../../data/models/journey.dart';
import '../../data/models/location_share_pin.dart';
import '../../data/models/meeting_place.dart';
import '../../data/models/world_city.dart';
import '../../data/services/backend_api_client.dart';
import '../../data/services/device_location_service.dart';
import '../../data/services/map_camera_prefs.dart';
import '../state/providers.dart';
import 'journey_map_points.dart';
import 'landmark_detail_sheet.dart';
import 'map_motion.dart';
import 'pulsing_meeting_pin.dart';

/// Interactive OpenStreetMap view of the preferred city, pickup, worksite and peer pins.
class JourneyMapScreen extends ConsumerStatefulWidget {
  const JourneyMapScreen({super.key, this.journeyId});

  final String? journeyId;

  @override
  ConsumerState<JourneyMapScreen> createState() => _JourneyMapScreenState();
}

class _JourneyMapScreenState extends ConsumerState<JourneyMapScreen>
    with
        WidgetsBindingObserver,
        RouteAware,
        SingleTickerProviderStateMixin {
  final _mapController = MapController();
  final _landmarkSearchController = TextEditingController();
  String _landmarkQuery = '';
  WorldCity _city = localWorldCities.first;
  WorldCity _savedCity = localWorldCities.first;
  JourneyOccurrence? _journey;
  JourneyLocationShares _shares = const JourneyLocationShares(
    sharingByMe: false,
    pins: [],
  );
  List<MeetingPlaceSuggestion> _curatedPlaces = const [];
  LatLng? _devicePoint;
  String? _highlightedPlaceId;
  String? _highlightedCircleName;
  bool _pulseHighlightedPin = false;
  Timer? _pulseTimer;
  Timer? _ageTimer;
  Timer? _landmarkFilterSaveTimer;
  Timer? _landmarkFilterFitTimer;
  Timer? _mapCameraSaveTimer;
  StreamSubscription<DeviceLocationFix>? _locationSub;
  AnimationController? _cameraRestoreController;
  bool _landmarkSheetOpen = false;
  RememberedMapCamera? _cameraBeforeLandmarkSheet;
  DateTime _ageNow = DateTime.now();
  WorldCity? _suggestedCity;
  bool _appInForeground = true;
  bool _mapRouteCovered = false;
  DateTime? _sharePollBackoffUntil;
  ModalRoute<void>? _mapRoute;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final route = ModalRoute.of(context);
    if (route is PageRoute<void> && !identical(route, _mapRoute)) {
      if (_mapRoute != null) {
        coleggoRouteObserver.unsubscribe(this);
      }
      _mapRoute = route;
      coleggoRouteObserver.subscribe(this, route);
    }
  }

  @override
  void dispose() {
    if (_mapRoute != null) {
      coleggoRouteObserver.unsubscribe(this);
    }
    WidgetsBinding.instance.removeObserver(this);
    _pulseTimer?.cancel();
    _ageTimer?.cancel();
    _landmarkFilterSaveTimer?.cancel();
    _landmarkFilterFitTimer?.cancel();
    _mapCameraSaveTimer?.cancel();
    unawaited(_locationSub?.cancel());
    _locationSub = null;
    _cancelCameraRestoreAnimation();
    _landmarkSearchController.dispose();
    _mapController.dispose();
    super.dispose();
  }

  void _scheduleMapCameraSave() {
    if (_landmarkSheetOpen) return;
    if (_landmarkQuery.trim().isNotEmpty) return;
    _mapCameraSaveTimer?.cancel();
    _mapCameraSaveTimer = Timer(const Duration(milliseconds: 400), () {
      if (!mounted || _landmarkSheetOpen) return;
      if (_landmarkQuery.trim().isNotEmpty) return;
      final camera = _mapController.camera;
      unawaited(
        ref.read(mapCameraPrefsProvider).save(
              cityId: _city.id,
              camera: rememberedMapCamera(
                center: camera.center,
                zoom: camera.zoom,
                rotation: camera.rotation,
              ),
            ),
      );
    });
  }

  void _persistRememberedMapCamera(RememberedMapCamera camera) {
    unawaited(
      ref.read(mapCameraPrefsProvider).save(
            cityId: _city.id,
            camera: camera,
          ),
    );
  }

  void _applyPersistedMapCamera(RememberedMapCamera camera) {
    _mapController.moveAndRotate(
      camera.center,
      camera.zoom,
      camera.rotation,
    );
  }

  void _cancelCameraRestoreAnimation() {
    _cameraRestoreController?.stop();
    _cameraRestoreController?.dispose();
    _cameraRestoreController = null;
  }

  void _restoreRememberedMapCamera(RememberedMapCamera target) {
    final reduceMotion = prefersReducedMapMotion(context);
    if (!shouldAnimateRememberedMapCameraRestore(
      prefersReducedMotion: reduceMotion,
    )) {
      _mapController.moveAndRotate(
        target.center,
        target.zoom,
        target.rotation,
      );
      return;
    }

    _cancelCameraRestoreAnimation();
    final camera = _mapController.camera;
    final latTween = Tween<double>(
      begin: camera.center.latitude,
      end: target.center.latitude,
    );
    final lngTween = Tween<double>(
      begin: camera.center.longitude,
      end: target.center.longitude,
    );
    final zoomTween = Tween<double>(begin: camera.zoom, end: target.zoom);
    final rotationTween = Tween<double>(
      begin: camera.rotation,
      end: target.rotation,
    );
    final controller = AnimationController(
      duration: kLandmarkCameraRestoreDuration,
      vsync: this,
    );
    _cameraRestoreController = controller;
    final animation = CurvedAnimation(
      parent: controller,
      curve: Curves.fastOutSlowIn,
    );
    controller.addListener(() {
      _mapController.moveAndRotate(
        LatLng(latTween.evaluate(animation), lngTween.evaluate(animation)),
        zoomTween.evaluate(animation),
        rotationTween.evaluate(animation),
      );
    });
    animation.addStatusListener((status) {
      if (status == AnimationStatus.completed ||
          status == AnimationStatus.dismissed) {
        if (identical(_cameraRestoreController, controller)) {
          _cancelCameraRestoreAnimation();
        } else {
          controller.dispose();
        }
      }
    });
    controller.forward();
  }

  void _clearLandmarkFilter() {
    final previous = _landmarkQuery;
    if (previous.trim().isEmpty) return;
    _landmarkSearchController.clear();
    setState(() => _landmarkQuery = '');
    _scheduleLandmarkFilterSave(_city.id, '');
    _scheduleLandmarkFilterFit();
    if (!mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        content: Text(landmarkFilterClearedSnackMessage()),
        action: SnackBarAction(
          label: 'Undo',
          onPressed: () => _restoreLandmarkFilter(previous),
        ),
      ),
    );
  }

  void _restoreLandmarkFilter(String query) {
    _applyLandmarkFilterQuery(query);
  }

  void _applyLandmarkFilterQuery(
    String query, {
    MeetingPlaceSuggestion? focusPlace,
  }) {
    if (!mounted) return;
    _landmarkSearchController.value = TextEditingValue(
      text: query,
      selection: TextSelection.collapsed(offset: query.length),
    );
    setState(() => _landmarkQuery = query);
    _scheduleLandmarkFilterSave(_city.id, query);
    if (focusPlace != null) {
      _landmarkFilterFitTimer?.cancel();
      _openLandmark(focusPlace);
      return;
    }
    _scheduleLandmarkFilterFit();
  }

  void _scheduleLandmarkFilterSave(String cityId, String query) {
    _landmarkFilterSaveTimer?.cancel();
    _landmarkFilterSaveTimer = Timer(const Duration(milliseconds: 400), () {
      unawaited(
        ref.read(landmarkFilterPrefsProvider).save(
              cityId: cityId,
              query: query,
            ),
      );
    });
  }

  void _scheduleLandmarkFilterFit() {
    _landmarkFilterFitTimer?.cancel();
    if (!shouldScheduleLandmarkFilterFit(
      landmarkSheetOpen: _landmarkSheetOpen,
    )) {
      return;
    }
    _landmarkFilterFitTimer = Timer(const Duration(milliseconds: 400), () {
      if (!mounted) return;
      _applyLandmarkFilterCamera();
    });
  }

  void _applyLandmarkFilterCamera() {
    if (!shouldScheduleLandmarkFilterFit(
      landmarkSheetOpen: _landmarkSheetOpen,
    )) {
      return;
    }
    final filtered = _mapPlaces;
    if (!shouldFitLandmarkFilterCamera(
      query: _landmarkQuery,
      filtered: filtered,
    )) {
      _fitPins();
      return;
    }
    final points = landmarkFilterCameraPoints(filtered);
    if (points.length == 1) {
      _mapController.move(points.first, 14);
      return;
    }
    try {
      final bounds = LatLngBounds.fromPoints(points);
      _mapController.fitCamera(
        CameraFit.bounds(
          bounds: bounds,
          padding: const EdgeInsets.all(48),
          maxZoom: 15,
        ),
      );
    } on Exception {
      _mapController.move(LatLng(_city.latitude, _city.longitude), 12);
    }
  }

  @override
  void didPushNext() {
    _setMapRouteCovered(true);
  }

  @override
  void didPopNext() {
    _setMapRouteCovered(false);
  }

  void _setMapRouteCovered(bool covered) {
    if (_mapRouteCovered == covered) return;
    _mapRouteCovered = covered;
    if (covered) {
      _ageTimer?.cancel();
      _ageTimer = null;
      _stopLocationWatch();
      return;
    }
    _syncAgeRefreshTimer();
    _syncLocationWatch();
    unawaited(_onPeerPinRefreshTick());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final foreground = state == AppLifecycleState.resumed;
    if (foreground == _appInForeground) return;
    _appInForeground = foreground;
    if (foreground) {
      _syncAgeRefreshTimer();
      _syncLocationWatch();
      unawaited(_onPeerPinRefreshTick());
    } else {
      _ageTimer?.cancel();
      _ageTimer = null;
      _stopLocationWatch();
    }
  }

  void _stopLocationWatch() {
    unawaited(_locationSub?.cancel());
    _locationSub = null;
  }

  void _syncLocationWatch() {
    if (!_appInForeground || _mapRouteCovered || _devicePoint == null) {
      _stopLocationWatch();
      return;
    }
    if (_locationSub != null) return;
    _locationSub = ref
        .read(appControllerProvider.notifier)
        .watchDeviceLocationFixes()
        .listen((fix) {
      if (!mounted) return;
      setState(() {
        _devicePoint = LatLng(fix.latitude, fix.longitude);
      });
    });
  }

  void _centreOnDevice() {
    final point = _devicePoint;
    if (point == null) return;
    _mapController.move(point, 14);
  }

  void _syncAgeRefreshTimer() {
    final needsRefresh = shouldRunPeerPinRefreshTimer(
      backendEnabled: ref.read(backendModeEnabledProvider),
      hasJourney: _journey != null,
      pins: _shares.pins,
      appInForeground: _appInForeground,
      mapRouteCovered: _mapRouteCovered,
    );
    if (!needsRefresh) {
      _ageTimer?.cancel();
      _ageTimer = null;
      return;
    }
    if (_ageTimer != null) return;
    _ageTimer = Timer.periodic(kPeerPinAgeRefreshInterval, (_) {
      if (!mounted) return;
      unawaited(_onPeerPinRefreshTick());
    });
  }

  Future<void> _onPeerPinRefreshTick() async {
    final shouldPoll = shouldPollJourneyLocationShares(
      backendEnabled: ref.read(backendModeEnabledProvider),
      hasJourney: _journey != null,
    );
    if (shouldPoll) {
      final now = DateTime.now();
      if (shouldSkipSharePollForBackoff(
        now: now,
        backoffUntil: _sharePollBackoffUntil,
      )) {
        setState(() => _ageNow = now);
        return;
      }
      final journeyId = _journey!.id;
      final shares = await ref
          .read(appControllerProvider.notifier)
          .loadJourneyLocationShares(journeyId);
      if (!mounted) return;
      final error = ref.read(appControllerProvider).errorMessage;
      final backoffUntil = isRateLimitedFailure(error)
          ? DateTime.now().add(mapSharePollBackoffDuration(error))
          : null;
      setState(() {
        _shares = shares;
        _ageNow = DateTime.now();
        _sharePollBackoffUntil = backoffUntil;
      });
      _syncAgeRefreshTimer();
      return;
    }
    setState(() => _ageNow = DateTime.now());
  }

  void _settleOnMeetingPin(MeetingPlaceSuggestion place) {
    if (!mounted) return;
    setState(() => _pulseHighlightedPin = false);
    _fitPins(focusPlace: place, settle: true);
  }

  void _startMeetingPinPulse(MeetingPlaceSuggestion place) {
    _pulseTimer?.cancel();
    final reduceMotion = prefersReducedMapMotion(
      context,
      userPrefersReduced: ref.read(reduceMapMotionProvider),
    );
    setState(() => _pulseHighlightedPin = true);
    if (reduceMotion) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _settleOnMeetingPin(place);
      });
      return;
    }
    _pulseTimer = Timer(kMeetingPinPulseDuration, () {
      _settleOnMeetingPin(place);
    });
  }

  Future<void> _detectCityFromDevice() async {
    setState(() => _loading = true);
    final detected = await ref
        .read(appControllerProvider.notifier)
        .detectPreferredCityFromDevice();
    if (!mounted) return;
    if (detected == null) {
      setState(() => _loading = false);
      final error = ref.read(appControllerProvider).errorMessage;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            error ?? 'Could not detect your city from this device.',
          ),
        ),
      );
      return;
    }
    _showPreferredCitySavedSnack(
      cityName: detected.city.displayLabel,
      undo: detected.undo,
    );
    await _load();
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
                  unawaited(
                    ref
                        .read(appControllerProvider.notifier)
                        .undoPreferredCityChange(undo!)
                        .then((_) {
                      if (mounted) unawaited(_load());
                    }),
                  );
                },
              )
            : null,
      ),
    );
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final notifier = ref.read(appControllerProvider.notifier);
    final state = ref.read(appControllerProvider);
    final savedCity = notifier.loadPreferredCity();
    final hadSavedCity = notifier.hasSavedPreferredCity();
    var city = savedCity;

    JourneyOccurrence? journey;
    final requestedId = widget.journeyId;
    if (requestedId != null) {
      for (final item in state.journeys) {
        if (item.id == requestedId) {
          journey = item;
          break;
        }
      }
    }
    journey ??= state.journeys.isEmpty ? null : state.journeys.first;

    JourneyLocationShares shares = const JourneyLocationShares(
      sharingByMe: false,
      pins: [],
    );
    if (journey != null && ref.read(backendModeEnabledProvider)) {
      shares = await notifier.loadJourneyLocationShares(journey.id);
    }

    final device = await notifier.readDeviceLocationFix();
    LatLng? devicePoint;
    WorldCity? suggestedCity;
    WorldCity? resolvedPlace;
    if (device.isOk && device.fix != null) {
      devicePoint = LatLng(device.fix!.latitude, device.fix!.longitude);
      resolvedPlace = await notifier.resolvePlaceFromCoordinates(
        latitude: device.fix!.latitude,
        longitude: device.fix!.longitude,
      );
      // The open map always frames on the device place, anywhere in the world.
      city = resolvedPlace;
      final distanceKm = haversineKm(
        savedCity.latitude,
        savedCity.longitude,
        device.fix!.latitude,
        device.fix!.longitude,
      );
      if (!hadSavedCity) {
        await notifier.savePreferredCity(resolvedPlace);
      } else {
        final shouldPrompt = shouldPromptPreferredCityMismatch(
          preferredCityId: savedCity.id,
          nearestCityId: resolvedPlace.id,
          distanceFromPreferredKm: distanceKm,
        );
        final dismissedNearer = ref
            .read(cityMismatchDismissPrefsProvider)
            .loadDismissedNearerId(savedCity.id);
        if (shouldPrompt && resolvedPlace.id != dismissedNearer) {
          suggestedCity = resolvedPlace;
        }
      }
    }

    final landmarkCityId = landmarkCityIdFor(resolvedPlace ?? city);
    final places = landmarkCityId == null
        ? const <MeetingPlaceSuggestion>[]
        : await notifier.searchMeetingPlaces(
            cityId: landmarkCityId,
            region: (resolvedPlace ?? city).countryCode,
            limit: 40,
          );

    if (!mounted) return;
    final highlight = _resolveCircleHighlight(
      places: places,
      preserveBoundId: _highlightedPlaceId,
    );
    final savedFilter =
        ref.read(landmarkFilterPrefsProvider).load(city.id);
    final savedCamera = ref.read(mapCameraPrefsProvider).load(city.id);
    setState(() {
      _city = city;
      _savedCity = savedCity;
      _journey = journey;
      _shares = shares;
      _curatedPlaces = places;
      _devicePoint = devicePoint;
      _highlightedPlaceId = highlight.placeId;
      _highlightedCircleName = highlight.circleName;
      _suggestedCity = suggestedCity;
      _landmarkQuery = savedFilter;
      _landmarkSearchController.value = TextEditingValue(
        text: savedFilter,
        selection: TextSelection.collapsed(offset: savedFilter.length),
      );
      _ageNow = DateTime.now();
      _loading = false;
    });
    _syncAgeRefreshTimer();
    _syncLocationWatch();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (shouldFitLandmarkFilterCamera(
        query: savedFilter,
        filtered: _mapPlaces,
      )) {
        _applyLandmarkFilterCamera();
      } else if (_devicePoint != null &&
          (savedCamera == null ||
              haversineKm(
                    savedCamera.center.latitude,
                    savedCamera.center.longitude,
                    _devicePoint!.latitude,
                    _devicePoint!.longitude,
                  ) >=
                  kPreferredCityMismatchKm)) {
        _centreOnDevice();
      } else if (shouldRestorePersistedMapCamera(
        query: savedFilter,
        hasPersistedCamera: savedCamera != null,
      )) {
        _applyPersistedMapCamera(savedCamera!);
      } else {
        _fitPins();
      }
    });
  }

  Future<void> _acceptSuggestedCity(WorldCity city) async {
    await ref.read(cityMismatchDismissPrefsProvider).clear();
    final undo = await ref
        .read(appControllerProvider.notifier)
        .savePreferredCity(city);
    if (!mounted) return;
    setState(() => _suggestedCity = null);
    _showPreferredCitySavedSnack(
      cityName: city.displayLabel,
      undo: undo,
    );
    await _load();
  }

  Future<void> _dismissSuggestedCity() async {
    final suggested = _suggestedCity;
    if (suggested != null) {
      await ref.read(cityMismatchDismissPrefsProvider).dismiss(
            preferredCityId: _savedCity.id,
            nearerCityId: suggested.id,
          );
    }
    if (!mounted) return;
    setState(() => _suggestedCity = null);
  }

  ({String? placeId, String? circleName}) _resolveCircleHighlight({
    required List<MeetingPlaceSuggestion> places,
    String? preserveBoundId,
  }) {
    final appState = ref.read(appControllerProvider);
    CommuteCircle? circle;
    if (appState.activeCircleId != null) {
      for (final item in appState.circles) {
        if (item.id == appState.activeCircleId) {
          circle = item;
          break;
        }
      }
    }
    circle ??= appState.circles.isEmpty ? null : appState.circles.first;
    if (circle == null) {
      return (placeId: preserveBoundId, circleName: _highlightedCircleName);
    }
    final resolved = resolveHighlightedMeetingPlace(
      places: places,
      placeId: circle.meetingPlaceId ?? preserveBoundId,
      label: circle.meetingPointArea,
      latitude: circle.meetingPlaceApproxLatitude,
      longitude: circle.meetingPlaceApproxLongitude,
    );
    return (
      placeId: resolved?.id ?? preserveBoundId,
      circleName: circle.name,
    );
  }

  MeetingPlaceSuggestion? get _highlightedPlace {
    return resolveHighlightedMeetingPlace(
      places: _curatedPlaces,
      placeId: _highlightedPlaceId,
    );
  }

  List<MeetingPlaceSuggestion> get _curatedMapPlaces {
    final trip = _journey?.tripCard;
    return filterCuratedPlacesForMap(
      places: _curatedPlaces,
      agreedLatitude: trip?.meetingPlaceApproxLatitude,
      agreedLongitude: trip?.meetingPlaceApproxLongitude,
      agreedPlaceId: trip?.meetingPlaceId,
      highlightedPlaceId: _highlightedPlaceId,
    );
  }

  List<MeetingPlaceSuggestion> get _mapPlaces {
    return filterPlacesByLandmarkQuery(
      _curatedMapPlaces,
      query: _landmarkQuery,
    );
  }

  void _fitPins({MeetingPlaceSuggestion? focusPlace, bool settle = false}) {
    if (focusPlace != null) {
      _mapController.move(
        LatLng(focusPlace.approxLatitude, focusPlace.approxLongitude),
        meetingPinCameraZoom(settle: settle),
      );
      return;
    }
    final trip = _journey?.tripCard;
    final highlighted = _highlightedPlace;
    final deviceDistanceKm = _devicePoint == null
        ? null
        : haversineKm(
            _city.latitude,
            _city.longitude,
            _devicePoint!.latitude,
            _devicePoint!.longitude,
          );
    final points = buildJourneyMapPoints(
      city: _city,
      devicePoint: _devicePoint,
      meetingPlaceLatitude: trip?.meetingPlaceApproxLatitude ??
          highlighted?.approxLatitude,
      meetingPlaceLongitude: trip?.meetingPlaceApproxLongitude ??
          highlighted?.approxLongitude,
      worksiteLatitude: trip?.worksiteApproxLatitude,
      worksiteLongitude: trip?.worksiteApproxLongitude,
      pins: _shares.pins,
      curatedPlaces: _mapPlaces,
      includeCityCentre: shouldIncludePreferredCityCentreInCameraFit(
        distanceFromDeviceKm: deviceDistanceKm,
      ),
    );
    if (points.length == 1) {
      _mapController.move(points.first, 12);
      return;
    }
    try {
      final bounds = LatLngBounds.fromPoints(points);
      _mapController.fitCamera(
        CameraFit.bounds(
          bounds: bounds,
          padding: const EdgeInsets.all(48),
          maxZoom: 14,
        ),
      );
    } on Exception {
      _mapController.move(LatLng(_city.latitude, _city.longitude), 12);
    }
  }

  Marker _pinMarker({
    required LatLng point,
    required Color color,
    required IconData icon,
    required String label,
    double size = 36,
    VoidCallback? onTap,
  }) {
    return Marker(
      point: point,
      width: 48,
      height: 48,
      alignment: Alignment.bottomCenter,
      child: Tooltip(
        message: label,
        child: GestureDetector(
          onTap: onTap,
          child: Icon(icon, color: color, size: size),
        ),
      ),
    );
  }

  List<LandmarkBindTarget> _organiserBindTargets() {
    final state = ref.read(appControllerProvider);
    final profileId = state.profile?.id;
    if (profileId == null || profileId.isEmpty) return const [];
    final targets = <LandmarkBindTarget>[];
    for (final circle in state.circles) {
      final isOrganiser = circle.members.any(
        (member) =>
            member.profileId == profileId &&
            member.role == CircleMemberRole.primaryDriver,
      );
      if (!isOrganiser) continue;
      targets.add(
        LandmarkBindTarget(circleId: circle.id, circleName: circle.name),
      );
    }
    final activeId = state.activeCircleId;
    if (activeId != null && targets.length > 1) {
      targets.sort((a, b) {
        if (a.circleId == activeId) return -1;
        if (b.circleId == activeId) return 1;
        return a.circleName.compareTo(b.circleName);
      });
    }
    return targets;
  }

  Future<void> _bindMeetingPoint({
    required MeetingPlaceSuggestion place,
    required LandmarkBindTarget target,
  }) async {
    await ref.read(appControllerProvider.notifier).updateCircleDetails(
          circleId: target.circleId,
          meetingPointLabel: place.label,
          meetingPlaceId: place.id,
        );
    if (!mounted) return;
    final error = ref.read(appControllerProvider).errorMessage;
    final ok = error == null || error.isEmpty;
    if (ok) {
      setState(() {
        _highlightedPlaceId = place.id;
        _highlightedCircleName = target.circleName;
      });
      _startMeetingPinPulse(place);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _fitPins(focusPlace: place);
      });
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'Meeting point set to ${place.label} for ${target.circleName}.'
              : error,
        ),
      ),
    );
  }

  Future<void> _openLandmark(MeetingPlaceSuggestion place) async {
    final camera = _mapController.camera;
    final remembered = rememberedMapCamera(
      center: camera.center,
      zoom: camera.zoom,
      rotation: camera.rotation,
    );
    _cameraBeforeLandmarkSheet = remembered;
    _persistRememberedMapCamera(remembered);
    _mapController.move(
      landmarkSuggestionCameraPoint(place),
      kLandmarkSuggestionFocusZoom,
    );
    _landmarkFilterFitTimer?.cancel();
    _landmarkSheetOpen = true;
    final bindTargets = _organiserBindTargets();
    try {
      await showLandmarkDetailSheet(
        context,
        place: place,
        bindTargets: bindTargets,
        onBindMeetingPoint: bindTargets.isEmpty
            ? null
            : (target) => _bindMeetingPoint(place: place, target: target),
      );
    } finally {
      if (mounted) {
        _landmarkSheetOpen = false;
        final remembered = _cameraBeforeLandmarkSheet;
        _cameraBeforeLandmarkSheet = null;
        if (shouldRestoreRememberedMapCamera(
          query: _landmarkQuery,
          hasRememberedCamera: remembered != null,
        )) {
          _restoreRememberedMapCamera(remembered!);
        } else if (shouldRefitLandmarkFilterAfterSheet(
          query: _landmarkQuery,
        )) {
          _scheduleLandmarkFilterFit();
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final trip = _journey?.tripCard;
    final mapPlaces = _mapPlaces;
    final highlighted = _highlightedPlace;
    final placeLabel = _city.displayLabel;
    final markers = <Marker>[
      if (_devicePoint == null ||
          haversineKm(
                _city.latitude,
                _city.longitude,
                _devicePoint!.latitude,
                _devicePoint!.longitude,
              ) >=
              0.3)
        _pinMarker(
          point: LatLng(_city.latitude, _city.longitude),
          color: Theme.of(context).colorScheme.primary,
          icon: Icons.location_city,
          label: _city.displayLabel,
        ),
      if (_devicePoint != null)
        _pinMarker(
          point: _devicePoint!,
          color: Colors.teal,
          icon: Icons.my_location,
          label: 'You (approximate)',
        ),
      if (trip?.meetingPlaceApproxLatitude != null &&
          trip?.meetingPlaceApproxLongitude != null &&
          trip?.meetingPlaceId != _highlightedPlaceId)
        _pinMarker(
          point: LatLng(
            trip!.meetingPlaceApproxLatitude!,
            trip.meetingPlaceApproxLongitude!,
          ),
          color: Colors.indigo,
          icon: Icons.hail,
          label: trip.meetingPointLabel ?? 'Agreed pickup',
        ),
      if (highlighted != null)
        Marker(
          point: LatLng(
            highlighted.approxLatitude,
            highlighted.approxLongitude,
          ),
          width: 56,
          height: 56,
          alignment: Alignment.bottomCenter,
          child: PulsingMeetingPin(
            pulsing: _pulseHighlightedPin,
            reduceMotion: ref.watch(reduceMapMotionProvider),
            tooltip: _highlightedCircleName == null
                ? 'Circle meeting point · ${highlighted.label}'
                : '$_highlightedCircleName meeting point · ${highlighted.label}',
            onTap: () => _openLandmark(highlighted),
          ),
        ),
      if (trip?.worksiteApproxLatitude != null &&
          trip?.worksiteApproxLongitude != null)
        _pinMarker(
          point: LatLng(
            trip!.worksiteApproxLatitude!,
            trip.worksiteApproxLongitude!,
          ),
          color: Colors.deepOrange,
          icon: Icons.apartment,
          label: trip.worksiteName ?? 'Worksite',
        ),
      for (final place in mapPlaces)
        _pinMarker(
          point: LatLng(place.approxLatitude, place.approxLongitude),
          color: Colors.blueGrey,
          icon: Icons.place_outlined,
          label: place.label,
          size: 28,
          onTap: () => _openLandmark(place),
        ),
      for (final pin in _shares.pins)
        _pinMarker(
          point: LatLng(pin.approxLatitude, pin.approxLongitude),
          color: pin.isMe ? Colors.teal : Colors.purple,
          icon: Icons.person_pin_circle,
          label:
              '${peerMapPinChipLabel(
                firstName: pin.firstName,
                isMe: pin.isMe,
                sharedAt: pin.sharedAt,
                stale: pin.stale,
                now: _ageNow,
              )} (approximate)',
        ),
    ];

    final backoffChipLabel = mapSharePollBackoffChipLabel(
      now: _ageNow,
      backoffUntil: _sharePollBackoffUntil,
    );
    final emptyFilterLabel = landmarkFilterEmptyLabel(
      query: _landmarkQuery,
      filtered: mapPlaces,
    );
    final suggestionNear = landmarkSuggestionNearPoint(
      city: _city,
      devicePoint: _devicePoint,
    );
    final spellingSuggestions = emptyFilterLabel == null
        ? const <MeetingPlaceSuggestion>[]
        : suggestLandmarkSpellings(
            _curatedMapPlaces,
            query: _landmarkQuery,
            nearLatitude: suggestionNear.latitude,
            nearLongitude: suggestionNear.longitude,
          );
    final chips = <Widget>[
      if (backoffChipLabel != null)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ActionChip(
            avatar: Icon(
              Icons.hourglass_top,
              color: Theme.of(context).colorScheme.outline,
            ),
            label: Text(backoffChipLabel),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text(
                    'Colleague pin updates paused briefly after too many requests. Ages still refresh locally.',
                  ),
                ),
              );
            },
          ),
        ),
      if (emptyFilterLabel != null)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ActionChip(
            avatar: Icon(
              Icons.search_off,
              color: Theme.of(context).colorScheme.outline,
            ),
            label: Text(emptyFilterLabel),
            backgroundColor:
                Theme.of(context).colorScheme.surfaceContainerHighest,
            onPressed: _clearLandmarkFilter,
          ),
        ),
      for (final place in spellingSuggestions)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: Builder(
            builder: (context) {
              final chip = ActionChip(
                avatar: Icon(
                  Icons.lightbulb_outline,
                  color: Theme.of(context).colorScheme.primary,
                ),
                label: Text(
                  landmarkFilterSuggestionChipLabel(
                    place,
                    distanceKm: haversineKm(
                      suggestionNear.latitude,
                      suggestionNear.longitude,
                      place.approxLatitude,
                      place.approxLongitude,
                    ),
                  ),
                ),
                onPressed: () => _applyLandmarkFilterQuery(
                  place.label,
                  focusPlace: place,
                ),
              );
              final tooltip = landmarkSuggestionTooltipLabel(place);
              if (tooltip == null) return chip;
              return Tooltip(message: tooltip, child: chip);
            },
          ),
        ),
      if (highlighted != null)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ActionChip(
            avatar: const Icon(Icons.hail, color: Colors.indigo),
            label: Text(
              _highlightedCircleName == null
                  ? 'Meeting point'
                  : '$_highlightedCircleName meeting point',
            ),
            onPressed: () => _openLandmark(highlighted),
          ),
        ),
      for (final place in mapPlaces)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ActionChip(
            avatar: const Icon(Icons.place_outlined, color: Colors.blueGrey),
            label: Text(place.label),
            onPressed: () => _openLandmark(place),
          ),
        ),
      for (final pin in _shares.pins)
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ActionChip(
            avatar: Icon(
              Icons.person_pin_circle,
              color: pin.isMe ? Colors.teal : Colors.purple,
            ),
            label: Text(
              peerMapPinChipLabel(
                firstName: pin.firstName,
                isMe: pin.isMe,
                sharedAt: pin.sharedAt,
                stale: pin.stale,
                now: _ageNow,
              ),
            ),
            onPressed: () => _mapController.move(
              LatLng(pin.approxLatitude, pin.approxLongitude),
              14,
            ),
          ),
        ),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(_city.mapTitle),
        actions: [
          IconButton(
            tooltip: 'Show me on the map',
            onPressed: _devicePoint == null ? null : _centreOnDevice,
            icon: const Icon(Icons.my_location),
          ),
          IconButton(
            tooltip: 'Use my location',
            onPressed: _loading ? null : _detectCityFromDevice,
            icon: const Icon(Icons.travel_explore),
          ),
          IconButton(
            tooltip: 'Refresh',
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          if (_suggestedCity != null)
            Material(
              color: Theme.of(context).colorScheme.secondaryContainer,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        preferredCityMismatchMessage(
                        preferredCityName: _savedCity.displayLabel,
                        nearerCityName: _suggestedCity!.displayLabel,
                        ),
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ),
                    TextButton(
                      onPressed: _loading ? null : _dismissSuggestedCity,
                      child: const Text('Keep'),
                    ),
                    FilledButton(
                      onPressed: _loading
                          ? null
                          : () => _acceptSuggestedCity(_suggestedCity!),
                      child: const Text('Switch'),
                    ),
                  ],
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Text(
              highlighted == null
                  ? 'You are shown on the map in $placeLabel. The pin follows your location while this map is open. Public pickups, worksite and journey-only colleague pins stay approximate. Exact home addresses are never shown.'
                  : 'Highlighted Circle meeting point: ${highlighted.label}'
                      '${_highlightedCircleName == null ? '' : ' ($_highlightedCircleName)'}. Exact home addresses are never shown.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: TextField(
              controller: _landmarkSearchController,
              enabled: !_loading,
              decoration: InputDecoration(
                isDense: true,
                labelText: 'Filter public pickups',
                hintText: 'Station, square, neighbourhood…',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _landmarkQuery.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Clear filter',
                        onPressed: _clearLandmarkFilter,
                        icon: const Icon(Icons.clear),
                      ),
              ),
              textInputAction: TextInputAction.search,
              onChanged: (value) {
                setState(() => _landmarkQuery = value);
                _scheduleLandmarkFilterSave(_city.id, value);
                _scheduleLandmarkFilterFit();
              },
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : FlutterMap(
                    mapController: _mapController,
                    options: MapOptions(
                      initialCenter: LatLng(_city.latitude, _city.longitude),
                      initialZoom: 12,
                      onMapEvent: (event) {
                        if (event is MapEventMoveEnd ||
                            event is MapEventRotateEnd) {
                          _scheduleMapCameraSave();
                        }
                      },
                    ),
                    children: [
                      TileLayer(
                        urlTemplate:
                            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.coleggo.coleggo',
                      ),
                      MarkerLayer(markers: markers),
                      const RichAttributionWidget(
                        attributions: [
                          TextSourceAttribution(
                            'OpenStreetMap contributors',
                          ),
                        ],
                      ),
                    ],
                  ),
          ),
          if (!_loading && chips.isNotEmpty)
            SizedBox(
              height: 72,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                children: chips,
              ),
            ),
        ],
      ),
    );
  }
}
