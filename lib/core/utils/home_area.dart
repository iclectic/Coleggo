/// Broad neighbourhood or town labels only. Exact home addresses are rejected.
const int kHomeAreaMaxLength = 60;

final _streetWord = RegExp(
  r'\b(street|st|road|rd|avenue|ave|lane|ln|drive|dr|close|way|court|place|terrace|crescent|boulevard|blvd)\b',
  caseSensitive: false,
);

String normaliseHomeArea(String value) =>
    value.trim().replaceAll(RegExp(r'\s+'), ' ');

bool looksLikeExactHomeAddress(String value) {
  final text = normaliseHomeArea(value);
  if (text.isEmpty) return false;
  if (text.length > kHomeAreaMaxLength) return true;
  if (RegExp(r'\b(flat|apartment|apt|unit)\s*\d+', caseSensitive: false)
      .hasMatch(text)) {
    return true;
  }
  if (RegExp(r'\d').hasMatch(text) && _streetWord.hasMatch(text)) return true;
  if (RegExp(r'^\d+[a-z]?\s+\S+', caseSensitive: false).hasMatch(text)) {
    return true;
  }
  return false;
}

String? homeAreaValidationError(String value) {
  final text = normaliseHomeArea(value);
  if (text.isEmpty) {
    return 'Enter a broad home area, such as a neighbourhood or town.';
  }
  if (looksLikeExactHomeAddress(text)) {
    return 'Use a broad area or town name. Do not enter a street address.';
  }
  return null;
}
