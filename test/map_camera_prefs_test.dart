import 'package:coleggo/data/models/world_city.dart';
import 'package:coleggo/data/services/map_camera_prefs.dart';
import 'package:coleggo/features/places/journey_map_points.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('MapCameraPrefs stores cameras per city', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = MapCameraPrefs(await SharedPreferences.getInstance());
    expect(prefs.load('de-berlin'), isNull);

    final berlin = rememberedMapCamera(
      center: const LatLng(52.52, 13.405),
      zoom: 12.5,
      rotation: 10,
    );
    await prefs.save(cityId: 'de-berlin', camera: berlin);
    expect(prefs.load('de-berlin'), berlin);
    expect(prefs.load('uk-london'), isNull);

    final london = rememberedMapCamera(
      center: const LatLng(51.5074, -0.1278),
      zoom: 11,
      rotation: 0,
    );
    await prefs.save(cityId: 'uk-london', camera: london);
    expect(prefs.load('uk-london'), london);
    expect(prefs.load('de-berlin'), berlin);

    await prefs.clear('de-berlin');
    expect(prefs.load('de-berlin'), isNull);
    expect(prefs.load('uk-london'), london);
  });

  test('shouldClearPersistedMapCameraOnPreferredCityChange only on change', () {
    expect(
      shouldClearPersistedMapCameraOnPreferredCityChange(
        previousCityId: 'de-berlin',
        nextCityId: 'uk-london',
      ),
      isTrue,
    );
    expect(
      shouldClearPersistedMapCameraOnPreferredCityChange(
        previousCityId: 'de-berlin',
        nextCityId: 'de-berlin',
      ),
      isFalse,
    );
    expect(
      shouldClearPersistedMapCameraOnPreferredCityChange(
        previousCityId: '  ',
        nextCityId: 'uk-london',
      ),
      isFalse,
    );
  });

  test('shouldOfferPreferredCityClearUndo when filter or camera exists', () {
    expect(
      shouldOfferPreferredCityClearUndo(snapshot: null),
      isFalse,
    );
    expect(
      shouldOfferPreferredCityClearUndo(
        snapshot: clearedCityMapLocalState(
          cityId: 'de-berlin',
          filterQuery: '',
        ),
      ),
      isFalse,
    );
    expect(
      shouldOfferPreferredCityClearUndo(
        snapshot: clearedCityMapLocalState(
          cityId: 'de-berlin',
          filterQuery: 'Hauptbahnhof',
        ),
      ),
      isTrue,
    );
    expect(
      shouldOfferPreferredCityClearUndo(
        snapshot: clearedCityMapLocalState(
          cityId: 'de-berlin',
          filterQuery: '',
          camera: rememberedMapCamera(
            center: const LatLng(52.52, 13.405),
            zoom: 12,
            rotation: 0,
          ),
        ),
      ),
      isTrue,
    );
  });

  test('shouldOfferPreferredCitySwitchUndo when undo payload exists', () {
    expect(shouldOfferPreferredCitySwitchUndo(undo: null), isFalse);
    const berlin = WorldCity(
      id: 'de-berlin',
      name: 'Berlin',
      countryCode: 'DE',
      countryName: 'Germany',
      latitude: 52.52,
      longitude: 13.405,
      timeZone: 'Europe/Berlin',
    );
    expect(
      shouldOfferPreferredCitySwitchUndo(
        undo: preferredCityChangeUndo(
          previousCity: berlin,
          clearedLocalMapState: clearedCityMapLocalState(
            cityId: 'uk-london',
            filterQuery: '',
          ),
        ),
      ),
      isTrue,
    );
  });
}
