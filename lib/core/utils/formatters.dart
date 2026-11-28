import 'package:intl/intl.dart';

const weekdayLabels = <int, String>{
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

String formatMinutes(int minutes) {
  final date = DateTime(2020, 1, 1, minutes ~/ 60, minutes % 60);
  return DateFormat('HH:mm').format(date);
}

/// Formats a Circle departure window for the API (`HH:MM-HH:MM`).
String formatDepartureWindow(int startMinutes, int endMinutes) {
  String two(int value) => value.toString().padLeft(2, '0');
  return '${two(startMinutes ~/ 60)}:${two(startMinutes % 60)}-'
      '${two(endMinutes ~/ 60)}:${two(endMinutes % 60)}';
}

/// Parses `HH:MM-HH:MM` (or a single start time) into start/end minutes.
({int start, int end})? parseDepartureWindow(String? raw) {
  if (raw == null || raw.trim().isEmpty) return null;
  final match = RegExp(
    r'^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$',
  ).firstMatch(raw.trim());
  if (match == null) return null;
  final start = int.parse(match.group(1)!) * 60 + int.parse(match.group(2)!);
  final end = int.parse(match.group(3)!) * 60 + int.parse(match.group(4)!);
  if (start < 0 || start > 1439 || end < 0 || end > 1439) return null;
  // end == start is invalid; end < start means overnight (for example 22:00-06:00).
  if (end == start) return null;
  return (start: start, end: end);
}

/// True when a departure window crosses midnight (end earlier than start).
bool isOvernightDepartureWindow(int startMinutes, int endMinutes) =>
    endMinutes < startMinutes;

String formatDays(Set<int> days) {
  final sorted = days.toList()..sort();
  return sorted.map((day) => weekdayLabels[day]).join(', ');
}

String pluralise(int count, String singular, [String? plural]) =>
    '$count ${count == 1 ? singular : plural ?? '${singular}s'}';
