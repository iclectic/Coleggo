import 'package:coleggo/data/services/landmark_filter_prefs.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('LandmarkFilterPrefs stores filters per city', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = LandmarkFilterPrefs(await SharedPreferences.getInstance());
    expect(prefs.load('de-berlin'), isEmpty);

    await prefs.save(cityId: 'de-berlin', query: 'Hauptbahnhof');
    expect(prefs.load('de-berlin'), 'Hauptbahnhof');
    expect(prefs.load('uk-london'), isEmpty);

    await prefs.save(cityId: 'uk-london', query: 'King\'s Cross');
    expect(prefs.load('uk-london'), 'King\'s Cross');
    expect(prefs.load('de-berlin'), 'Hauptbahnhof');

    await prefs.save(cityId: 'de-berlin', query: '  ');
    expect(prefs.load('de-berlin'), isEmpty);
    expect(prefs.load('uk-london'), 'King\'s Cross');

    await prefs.save(cityId: 'uk-london', query: 'King\'s Cross');
    await prefs.clear('uk-london');
    expect(prefs.load('uk-london'), isEmpty);
  });
}
