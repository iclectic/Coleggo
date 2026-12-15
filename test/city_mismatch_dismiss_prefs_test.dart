import 'package:coleggo/data/services/city_mismatch_dismiss_prefs.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('CityMismatchDismissPrefs stores a preferred/nearer pair', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = CityMismatchDismissPrefs(await SharedPreferences.getInstance());
    expect(prefs.loadDismissedNearerId('uk-london'), isNull);

    await prefs.dismiss(
      preferredCityId: 'uk-london',
      nearerCityId: 'de-berlin',
    );
    expect(prefs.loadDismissedNearerId('uk-london'), 'de-berlin');
    expect(prefs.loadDismissedNearerId('fr-paris'), isNull);

    await prefs.clear();
    expect(prefs.loadDismissedNearerId('uk-london'), isNull);
  });

  test('CityMismatchDismissPrefs replaces the previous dismiss pair', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = CityMismatchDismissPrefs(await SharedPreferences.getInstance());
    await prefs.dismiss(
      preferredCityId: 'uk-london',
      nearerCityId: 'de-berlin',
    );
    await prefs.dismiss(
      preferredCityId: 'uk-london',
      nearerCityId: 'nl-amsterdam',
    );
    expect(prefs.loadDismissedNearerId('uk-london'), 'nl-amsterdam');
  });
}
