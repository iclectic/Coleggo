import 'recent_journey.dart';

class RecentJourneyPage {
  const RecentJourneyPage({
    required this.journeys,
    required this.limit,
    required this.offset,
    required this.hasMore,
    this.nextOffset,
    this.cursor,
    this.nextCursor,
    this.state = 'all',
    this.circleId,
    this.from,
    this.to,
  });

  final List<RecentJourneySummary> journeys;
  final int limit;
  final int offset;
  final bool hasMore;
  final int? nextOffset;
  final String? cursor;
  final String? nextCursor;
  final String state;
  final String? circleId;
  final String? from;
  final String? to;

  factory RecentJourneyPage.fromJson(Map<String, dynamic> json) {
    final listed = json['journeys'] as List<dynamic>? ?? const [];
    final rawState = (json['state'] as String?)?.trim().toLowerCase();
    final state = rawState == 'completed' || rawState == 'archived'
        ? rawState!
        : 'all';
    final rawCircleId = (json['circleId'] as String?)?.trim();
    final rawFrom = (json['from'] as String?)?.trim();
    final rawTo = (json['to'] as String?)?.trim();
    return RecentJourneyPage(
      journeys: listed
          .whereType<Map<String, dynamic>>()
          .map(RecentJourneySummary.fromJson)
          .toList(),
      limit: json['limit'] as int? ?? 10,
      offset: json['offset'] as int? ?? 0,
      hasMore: json['hasMore'] == true,
      nextOffset: json['nextOffset'] as int?,
      cursor: json['cursor'] as String?,
      nextCursor: json['nextCursor'] as String?,
      state: state,
      circleId:
          rawCircleId != null && rawCircleId.isNotEmpty ? rawCircleId : null,
      from: rawFrom != null && rawFrom.isNotEmpty ? rawFrom : null,
      to: rawTo != null && rawTo.isNotEmpty ? rawTo : null,
    );
  }
}
